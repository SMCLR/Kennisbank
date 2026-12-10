---
id: appdb-mail-postfix-relay-smtp-configureren
title: Postfix configureren als veilige uitgaande SMTP-relay (smarthost) voor applicatieservers
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Postfix op een Linux-applicatieserver inricht als lokale null-client die uitgaande e-mail versleuteld en geauthenticeerd doorstuurt naar een centrale smarthost.
kind: procedure
platform: Linux / Postfix
difficulty: gemiddeld
tech: [Postfix, SMTP, TLS, SASL, Linux]
tags: [postfix, smtp, smarthost, relayhost, mail-relay, tls, sasl, applicatiemail, mailqueue, linux]
wp: [P2-K1-W1, P2-K1-W3]
related: [applicatie-smtp-verzending-app-wachtwoord-oauth, appdb-mail-dkim-opendkim-signing-applicaties, appdb-mail-bounce-handling-spf-dmarc-alignment]
status: practice
errorcodes: []
source: Postfix Documentation | https://www.postfix.org/STANDARD_CONFIGURATION_README.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Applicaties op Linux-servers versturen systeemmeldingen, facturen en wachtwoordresets vaak via `localhost:25` of `/usr/sbin/sendmail`. Door Postfix in te richten als lokale uitgaande SMTP-relay (smarthost-client) vangt Postfix deze berichten lokaal in een wachtrij op en levert ze met verplichte TLS-versleuteling en SASL-authenticatie af bij een vertrouwde mailrelay, zonder dat de applicatieserver zelf rechtstreeks mail op internet hoeft af te leveren.

## Werking en kernbegrippen

Een applicatieserver met Postfix in null-clientmodus accepteert uitsluitend e-mail vanaf `loopback-only` (`127.0.0.1` en `::1`) zodat de server geen open relay kan worden. Alle uitgaande berichten gaan naar één gedefinieerde `relayhost` op poort `587` (SMTP Submission) met STARTTLS en gebruikersnaam/wachtwoord via SASL. Als de smarthost tijdelijk onbereikbaar is, bewaart Postfix het bericht veilig in `/var/spool/postfix/deferred` en probeert het automatisch opnieuw.

| Parameter in `main.cf` | Aanbevolen waarde | Functie |
| --- | --- | --- |
| `inet_interfaces` | `loopback-only` | Luistert alleen op localhost; blokkeert externe SMTP-verbindingen |
| `relayhost` | `[smtp.relay.example.nl]:587` | Stuurt alle mail naar de smarthost zonder MX-lookup (vierkante haken) |
| `smtp_sasl_auth_enable` | `yes` | Schakelt SMTP-authenticatie richting de smarthost in |
| `smtp_sasl_security_options` | `noanonymous` | Staat wachtwoordauthenticatie over TLS toe en weigert anonieme login |
| `smtp_tls_security_level` | `encrypt` | Dwingt STARTTLS af; weigert onversleutelde verzending |
| `smtp_tls_CAfile` | `/etc/ssl/certs/ca-certificates.crt` | Verifieert het servercertificaat van de smarthost |
| `mydestination` | leeg | Voorkomt lokale aflevering zodat ook systeemmail naar de relay gaat |

## Configuratie en commando's

Installeer Postfix en de benodigde SASL-bibliotheken op een Debian/Ubuntu-server.

```bash change
sudo apt-get update
sudo apt-get install -y postfix libsasl2-modules ca-certificates mailutils
```

Configureer `/etc/postfix/main.cf` als strikte uitgaande relay-client.

```ini change
# Fragment in /etc/postfix/main.cf
myhostname = app01.example.nl
myorigin = /etc/mailname
inet_interfaces = loopback-only
inet_protocols = ipv4
mydestination =

relayhost = [smtp.relay.example.nl]:587

smtp_sasl_auth_enable = yes
smtp_sasl_password_maps = hash:/etc/postfix/sasl_passwd
smtp_sasl_security_options = noanonymous
smtp_tls_security_level = encrypt
smtp_tls_CAfile = /etc/ssl/certs/ca-certificates.crt
smtp_tls_loglevel = 1
```

Sla de inloggegevens van de smarthost op in `/etc/postfix/sasl_passwd`, zet strikte bestandsrechten en genereer de hash-tabel met `postmap`.

```bash change
sudo tee /etc/postfix/sasl_passwd > /dev/null << 'EOF'
[smtp.relay.example.nl]:587 example_app_user:<relay-wachtwoord>
EOF

sudo chmod 0600 /etc/postfix/sasl_passwd
sudo postmap /etc/postfix/sasl_passwd
sudo chmod 0600 /etc/postfix/sasl_passwd.db
sudo postfix check
sudo systemctl reload postfix
```

Verstuur vervolgens een testbericht en controleer de wachtrij en logregels.

```bash safe
echo "Testbericht vanaf app01" | mail -s "Postfix relay test" -r noreply@example.nl beheer@example.nl
mailq
sudo tail -n 20 /var/log/mail.log
```

## Voorbeeld

Een geslaagde aflevering met verplichte TLS naar de smarthost verschijnt als volgt in `/var/log/mail.log`:

```text output
Dec 09 10:14:22 app01 postfix/pickup[2140]: 8C4F21004B1: uid=1000 from=<noreply@example.nl>
Dec 09 10:14:22 app01 postfix/qmgr[2141]: 8C4F21004B1: from=<noreply@example.nl>, size=398, nrcpt=1 (queue active)
Dec 09 10:14:23 app01 postfix/smtp[2419]: Untrusted TLS connection established to smtp.relay.example.nl[198.51.100.25]:587: TLSv1.3 with cipher TLS_AES_256_GCM_SHA384 (256/256 bits)
Dec 09 10:14:23 app01 postfix/smtp[2419]: 8C4F21004B1: to=<beheer@example.nl>, relay=smtp.relay.example.nl[198.51.100.25]:587, delay=1.1, delays=0.05/0.02/0.48/0.55, dsn=2.0.0, status=sent (250 2.0.0 Ok: queued as 91A0D4401)
Dec 09 10:14:23 app01 postfix/qmgr[2141]: 8C4F21004B1: removed
```

## Veelvoorkomende fouten

- `postmap /etc/postfix/sasl_passwd` vergeten uit te voeren na het aanpassen van het wachtwoord, waardoor Postfix `error: open database /etc/postfix/sasl_passwd.db: No such file or directory` meldt.
- De vierkante haken rond `[smtp.relay.example.nl]:587` weglaten, waardoor Postfix een MX-lookup doet op de hostnaam in plaats van direct verbinding te maken met het A/AAAA-record.
- `libsasl2-modules` niet installeren, wat resulteert in `SASL authentication failed; cannot authenticate to server: no mechanism available`.
- `inet_interfaces = all` laten staan op een applicatieserver met publiek IP-adres, waardoor poort 25 onnodig extern bereikbaar is.

## Controle achteraf

- Controleer met `ss -tlnp | grep :25` dat Postfix uitsluitend op `127.0.0.1:25` luistert.
- Verifieer met `postconf -n` dat alle actieve afwijkingen van de standaardconfiguratie overeenkomen met het ontwerp.
- Controleer met `postqueue -p` dat de mailwachtrij leeg is (`Mail queue is empty`) nadat de testmail is verstuurd.

---
id: appdb-mail-mailpit-mailhog-testomgeving
title: E-mailverzending in ontwikkel- en testomgevingen veilig afvangen met Mailpit
category: applicaties-databases
subcategory: Applicatiebeheer
description: Beschrijft hoe je Mailpit inzet als lokale SMTP-sink met webinterface en REST-API om applicatiemail in ontwikkel- en acceptatieomgevingen veilig af te vangen en te testen.
kind: procedure
platform: Linux / Docker
difficulty: beginner
tech: [Mailpit, Docker, SMTP, REST API]
tags: [mailpit, mailhog, smtp-sink, testomgeving, docker-compose, e-mail-testen, ci-cd, html-mail, devops, staging]
wp: [P2-K1-W1, B1-K3-W1]
related: [docker-compose-applicatiestack, applicatie-smtp-verzending-app-wachtwoord-oauth, appdb-mail-postfix-relay-smtp-configureren]
status: practice
errorcodes: []
source: Mailpit Documentation | https://mailpit.axllent.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In ontwikkel-, test- en acceptatieomgevingen mag een applicatie nooit per ongeluk echte e-mails versturen naar klanten of medewerkers, bijvoorbeeld na het terugzetten van een geanonimiseerde productiedatabase. Met Mailpit (de actief onderhouden opvolger van MailHog) vang je al het uitgaande SMTP-verkeer lokaal af, inspecteer je HTML-weergave en headers in een browser en verifieer je verzonden berichten geautomatiseerd via een HTTP-API.

## Werking en kernbegrippen

Mailpit draait als lichtgewicht Go-binary of Docker-container en biedt standaard twee poorten aan: een SMTP-server op poort `1025` en een webinterface plus JSON-API op poort `8025`. Berichten worden opgeslagen in een snelle SQLite-database (in-memory of op schijf) en verlaten de server niet, tenzij je expliciet de relay-functie inschakelt.

| Instelling / omgevingsvariabele | Standaard / voorbeeld | Doel |
| --- | --- | --- |
| `MP_SMTP_BIND_ADDR` | `0.0.0.0:1025` | Bind-adres en poort voor uitgaande applicatiemail |
| `MP_UI_BIND_ADDR` | `0.0.0.0:8025` | Bind-adres en poort voor webinterface en API |
| `MP_MAX_MESSAGES` | `500` | Maximaal aantal bewaarde berichten voordat oudste verdwijnen |
| `MP_SMTP_AUTH_ACCEPT_ANY` | `true` | Accepteert elke SMTP-login zodat app-configuraties met credentials werken |
| `MP_SMTP_AUTH_ALLOW_INSECURE` | `true` | Staat `PLAIN`/`LOGIN` toe zonder TLS op intern Docker-netwerk |
| `MP_DATABASE` | `/data/mailpit.db` | Optionele persistente opslag tussen container-herstarts |

## Configuratie en commando's

Voeg Mailpit toe als service in `compose.yaml` binnen je applicatiestack en bind de webinterface op de host alleen aan `127.0.0.1` zodat onbevoegden op het netwerk geen testmails kunnen meelezen.

```yaml
services:
  mailpit:
    image: axllent/mailpit:v1.21
    container_name: app-mailpit
    restart: unless-stopped
    ports:
      - "127.0.0.1:8025:8025"
    environment:
      MP_MAX_MESSAGES: 500
      MP_SMTP_AUTH_ACCEPT_ANY: "true"
      MP_SMTP_AUTH_ALLOW_INSECURE: "true"
      MP_DATABASE: /data/mailpit.db
    volumes:
      - mailpit_data:/data
    networks:
      - app_internal

volumes:
  mailpit_data:

networks:
  app_internal:
```

Verwijs de applicatie in `.env` van de testomgeving naar de servicenaam `mailpit` op poort `1025`.

```ini change
# Fragment in .env (test/staging)
MAIL_HOST=mailpit
MAIL_PORT=1025
MAIL_USERNAME=test_app_user
MAIL_PASSWORD=<dummy-wachtwoord>
MAIL_ENCRYPTION=none
```

Start de container, verstuur een testmail en vraag de afgevangen berichten op via de Mailpit REST-API (ideaal voor integratietests).

```bash change
docker compose up -d mailpit
```

```bash safe
curl -s http://127.0.0.1:8025/api/v1/messages | jq '.messages[] | {ID, Subject, From: .From.Address, To: [.To[].Address]}'
```

## Voorbeeld

De REST-API van Mailpit levert direct gestructureerde JSON terug waarmee je in een CI/CD-pipeline kunt controleren of een wachtwoordreset-mail daadwerkelijk is verstuurd:

```text output
{
  "ID": "a8V7xK2mQp9LzN1r",
  "Subject": "Wachtwoord opnieuw instellen",
  "From": "noreply@staging.example.nl",
  "To": [
    "tester@example.nl"
  ]
}
```

Via `http://127.0.0.1:8025` open je dezelfde mail in de browser om zowel de HTML-versie, platte-tekstversie, bijlagen als ruwe MIME-headers te controleren.

## Veelvoorkomende fouten

- Poort `8025` zonder `127.0.0.1:` of authenticatie blootstellen op een publieke stagingserver, waardoor wachtwoordreset-links voor iedereen leesbaar worden.
- `MP_SMTP_AUTH_ALLOW_INSECURE` vergeten aan te zetten wanneer de applicatie wél een gebruikersnaam en wachtwoord meestuurt zonder STARTTLS, wat een SMTP-authenticatiemelding veroorzaakt.
- Geen `MP_MAX_MESSAGES`-limiet instellen tijdens loadtests, waardoor het geheugen of de schijf van de testserver volloopt met tienduizenden testberichten.
- Per ongeluk productie-SMTP-credentials in het omgevingsbestand van de acceptatieomgeving laten staan na een kopieeractie.

## Controle achteraf

- Controleer met `docker compose ps mailpit` dat de container gezond draait.
- Trigger een formulier of wachtwoordreset in de applicatie en bevestig dat het bericht binnen enkele seconden zichtbaar is op `http://127.0.0.1:8025`.
- Controleer met `curl -s http://127.0.0.1:8025/api/v1/info` de actieve versie en het aantal opgeslagen berichten.

---
id: appdb-mail-dkim-opendkim-signing-applicaties
title: Uitgaande applicatiemail ondertekenen met DKIM en verifiëren via DNS-headers
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je uitgaande applicatiemail cryptografisch ondertekent met OpenDKIM en Postfix, de publieke sleutel publiceert in DNS en de geldigheid van de DKIM-handtekening controleert.
kind: procedure
platform: Linux / Postfix
difficulty: gevorderd
tech: [DKIM, OpenDKIM, Postfix, DNS]
tags: [dkim, opendkim, postfix, milter, dns-txt, e-mailbeveiliging, deliverability, smtp, headers, rsa]
wp: [P2-K1-W3, P2-K2-W1]
related: [appdb-mail-postfix-relay-smtp-configureren, appdb-mail-bounce-handling-spf-dmarc-alignment, applicatie-smtp-verzending-app-wachtwoord-oauth]
status: practice
errorcodes: []
source: OpenDKIM Documentation | http://www.opendkim.org/docs.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder geldige DKIM-handtekening (DomainKeys Identified Mail) markeren ontvangende mailservers zoals Microsoft 365 en Gmail applicatiemail sneller als spam of weigeren ze berichten bij een strikt DMARC-beleid. Met OpenDKIM gekoppeld aan Postfix onderteken je elk uitgaand bericht cryptografisch met een privésleutel, terwijl ontvangers de integriteit en herkomst verifiëren via een TXT-record in DNS.

## Werking en kernbegrippen

DKIM berekent een cryptografische hash over geselecteerde headers (zoals `From`, `To`, `Subject`, `Date`) en de body van de e-mail, en plaatst de ondertekende waarde in de header `DKIM-Signature`. De gebruikte sleutel wordt geïdentificeerd door het domein (`d=`) en een selector (`s=`), bijvoorbeeld `app2026._domainkey.example.nl`. Door per applicatie of per jaar een eigen selector te kiezen kun je sleutels roteren zonder downtime.

| Onderdeel | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| Selector (`s=`) | `app2026` | Bepaalt het subdomein `<selector>._domainkey.<domein>` in DNS |
| Sleutellengte | `2048` bits RSA | Huidige veiligheidsstandaard; 1024 bits wordt afgeraden |
| Canonicalization (`c=`) | `relaxed/simple` | Staat kleine witruimte-aanpassingen in headers toe, body blijft strikt |
| Milter-socket | `local:/run/opendkim/opendkim.sock` | Lokale Unix-socket waarmee Postfix berichten aan OpenDKIM aanbiedt |
| `SigningTable` | `refile:/etc/opendkim/signing.table` | Koppelt afzenderadressen aan een sleutelvermelding |
| `KeyTable` | `/etc/opendkim/key.table` | Koppelt elke sleutelvermelding aan het pad van de `.private`-sleutel |

## Configuratie en commando's

Installeer OpenDKIM en genereer een 2048-bits RSA-sleutelpaar voor selector `app2026` en domein `example.nl`.

```bash change
sudo apt-get update
sudo apt-get install -y opendkim opendkim-tools
sudo mkdir -p /etc/opendkim/keys/example.nl
sudo opendkim-genkey -b 2048 -d example.nl -D /etc/opendkim/keys/example.nl -s app2026 -v
sudo chown -R opendkim:opendkim /etc/opendkim
sudo chmod 0600 /etc/opendkim/keys/example.nl/app2026.private
```

Configureer `/etc/opendkim.conf` met de tabellen en de Unix-socket binnen de Postfix-chroot (indien Postfix in chroot draait op `/var/spool/postfix`).

```ini change
# Fragment in /etc/opendkim.conf
Syslog                  yes
SyslogSuccess           yes
Canonicalization        relaxed/simple
Mode                    sv
SubDomains              no
Socket                  local:/var/spool/postfix/opendkim/opendkim.sock
UserID                  opendkim
UMask                   007

KeyTable                /etc/opendkim/key.table
SigningTable            refile:/etc/opendkim/signing.table
ExternalIgnoreList      /etc/opendkim/trusted.hosts
InternalHosts           /etc/opendkim/trusted.hosts
```

Vul de tabellen en koppel OpenDKIM als milter aan Postfix.

```bash change
sudo mkdir -p /var/spool/postfix/opendkim
sudo chown opendkim:postfix /var/spool/postfix/opendkim
sudo usermod -aG opendkim postfix

echo "app2026._domainkey.example.nl example.nl:app2026:/etc/opendkim/keys/example.nl/app2026.private" | sudo tee /etc/opendkim/key.table
echo "*@example.nl app2026._domainkey.example.nl" | sudo tee /etc/opendkim/signing.table
printf "127.0.0.1\nlocalhost\n" | sudo tee /etc/opendkim/trusted.hosts

sudo postconf -e "milter_default_action = accept"
sudo postconf -e "milter_protocol = 6"
sudo postconf -e "smtpd_milters = local:opendkim/opendkim.sock"
sudo postconf -e "non_smtpd_milters = local:opendkim/opendkim.sock"

sudo systemctl restart opendkim
sudo systemctl reload postfix
```

Toon het gegenereerde publieke DNS-record om dit bij je DNS-provider als TXT-record aan te maken, en test daarna de DNS-publicatie met `opendkim-testkey`.

```bash safe
sudo cat /etc/opendkim/keys/example.nl/app2026.txt
dig +short TXT app2026._domainkey.example.nl
sudo opendkim-testkey -d example.nl -s app2026 -vvv
```

## Voorbeeld

Wanneer het TXT-record correct is gepubliceerd en overeenkomt met de privésleutel op de server, geeft `opendkim-testkey` een duidelijke bevestiging:

```text output
opendkim-testkey: using default configfile /etc/opendkim.conf
opendkim-testkey: checking key 'app2026._domainkey.example.nl'
opendkim-testkey: key not secure
opendkim-testkey: key OK
```

Opmerking: `key not secure` betekent enkel dat DNSSEC op het domein niet actief of niet gevalideerd is; `key OK` bevestigt dat de publieke sleutel in DNS exact overeenkomt met de privésleutel.

## Veelvoorkomende fouten

- `non_smtpd_milters` vergeten in te stellen in Postfix, waardoor mail verstuurd via `/usr/sbin/sendmail` (zoals vanuit PHP of cron) niet wordt ondertekend.
- Een 2048-bits TXT-record als één ongesplitste string van meer dan 255 tekens invoeren bij een DNS-paneel dat dit niet automatisch splitst, waardoor de publieke sleutel ongeldig wordt.
- Verkeerde rechten op `/var/spool/postfix/opendkim/opendkim.sock`, waardoor Postfix `Permission denied` logt bij het aanroepen van de milter.
- De mailbody aanpassen ná het ondertekenen (bijvoorbeeld door een disclaimer-footer op een tussenliggende gateway), waardoor de body-hash (`bh=`) faalt.

## Controle achteraf

- Stuur een testmail naar een extern testadres en controleer in de ontvangen mailheaders dat `Authentication-Results` de waarde `dkim=pass header.d=example.nl header.s=app2026` bevat.
- Controleer `/var/log/mail.log` op `DKIM-Signature field added (s=app2026, d=example.nl)`.
- Plan periodieke sleutelrotatie met een nieuwe selector (bijvoorbeeld `app2027`) voordat je oude DNS-records verwijdert.

---
id: appdb-mail-bounce-handling-spf-dmarc-alignment
title: E-mailbounces, SPF/DKIM-alignment en deliverability-problemen bij applicatiemail oplossen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je harde en zachte e-mailbounces onderscheidt, SPF- en DKIM-alignment voor DMARC controleert en deliverability-storingen bij applicatiemail systematisch oplost.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SMTP, SPF, DKIM, DMARC, DNS]
tags: [deliverability, bounce-handling, spf, dkim, dmarc, alignment, smtp-codes, envelope-from, dns-txt, troubleshooting]
wp: [B1-K3-W1, P2-K1-W3]
related: [appdb-mail-postfix-relay-smtp-configureren, appdb-mail-dkim-opendkim-signing-applicaties, applicatie-smtp-verzending-app-wachtwoord-oauth]
status: practice
errorcodes: []
source: RFC 7489 DMARC | https://datatracker.ietf.org/doc/html/rfc7489 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer applicatiemail (zoals facturen of meldingen) in de spammap belandt of onbezorgd terugkomt, ligt de oorzaak meestal bij ontbrekende SPF/DKIM-alignment onder DMARC of bij onverwerkte bounces die de afzenderreputatie aantasten. Met een gestructureerde analyse van SMTP-statuscodes, headers en DNS-records spoor je de exacte oorzaak snel op.

## Werking en kernbegrippen

DMARC controleert niet alleen of SPF of DKIM slaagt, maar ook of het domein overeenkomt (*alignment*) met de zichtbare `Header From` (het adres dat de gebruiker ziet).
- **SPF-alignment**: vergelijkt het domein in `Envelope From` (`Return-Path` / `MAIL FROM`) met `Header From`.
- **DKIM-alignment**: vergelijkt het domein in `d=` van de `DKIM-Signature` met `Header From`.

Daarnaast maken mailservers onderscheid tussen tijdelijke fouten (**soft bounces**, 4xx-codes) die automatisch opnieuw geprobeerd worden en permanente fouten (**hard bounces**, 5xx-codes) waarbij je het adres in de applicatie moet blokkeren of markeren.

| SMTP-code / DSN | Type bounce | Betekenis | Aanbevolen actie in applicatie |
| --- | --- | --- | --- |
| `421 4.7.0` | Soft bounce | Tijdelijke rate-limit of greylisting bij ontvanger | Mailqueue laten retryen met exponentiële backoff |
| `452 4.2.2` | Soft bounce | Mailbox van ontvanger is tijdelijk vol | Tijdelijk opnieuw proberen; na enkele dagen melden |
| `550 5.1.1` | Hard bounce | Gebruiker of mailbox bestaat niet | Adres direct onderdrukken (suppression list) |
| `550 5.7.26` | Hard bounce | SPF/DKIM/DMARC-validatie geweigerd door ontvanger | DNS-records en alignment herstellen |
| `554 5.7.1` | Hard bounce | Afzender-IP of domein staat op blokkeerlijst (DNSBL) | Reputatie, PTR-record en verzendvolume onderzoeken |

## Diagnosecommando's

Controleer de gepubliceerde SPF-, DMARC- en PTR-records (reverse DNS) van het verzendende domein en IP-adres.

```bash safe
# SPF-record op hoofddomein controleren
dig +short TXT example.nl | grep "v=spf1"

# DMARC-beleid controleren
dig +short TXT _dmarc.example.nl

# Reverse DNS (PTR) van de verzendende mailserver controleren
dig +short -x 198.51.100.25
```

Inspecteer de Postfix-wachtrij op vastgelopen berichten en filter recente 4xx/5xx-afwijzingen uit de maillog.

```bash safe
postqueue -p
sudo grep -E "status=(bounced|deferred)" /var/log/mail.log | tail -n 20
```

Controleer in een verzonden testmail de header `Authentication-Results` om te zien of SPF en DKIM niet alleen `pass` geven, maar ook uitgelijnd zijn op hetzelfde organisatiedomein.

```text output
Authentication-Results: mx.ontvanger.example;
    spf=pass (sender IP is 198.51.100.25) smtp.mailfrom=bounces@mail.example.nl;
    dkim=pass header.d=example.nl header.s=app2026;
    dmarc=pass (p=QUARANTINE sp=QUARANTINE dis=NONE) header.from=example.nl
```

## Voorbeeld

In de bovenstaande header slaagt DMARC met `dmarc=pass`:
- `smtp.mailfrom=bounces@mail.example.nl` valt onder het organisatiedomein `example.nl` (relaxed SPF-alignment slaagt).
- `header.d=example.nl` komt exact overeen met `header.from=example.nl` (DKIM-alignment slaagt).

Zou de applicatie daarentegen een `Return-Path` van een externe provider (zoals `bounce@relayprovider.net`) gebruiken zonder geldige DKIM-handtekening op `example.nl`, dan slaagt SPF technisch wel, maar faalt DMARC wegens ontbrekende alignment.

## Veelvoorkomende fouten

- Meer dan 10 DNS-lookups in één SPF-record opnemen via geneste `include:`-vermeldingen, wat leidt tot `SPF PermError` en afwijzing.
- Meerdere aparte `v=spf1`-TXT-records op hetzelfde domein aanmaken in plaats van alle bronnen in één SPF-record te combineren.
- Harde bounces (`550 5.1.1`) negeren en herhaaldelijk naar niet-bestaande adressen blijven mailen, waardoor de verzendreputatie daalt en legitieme mail in spam belandt.
- DMARC direct op `p=reject` zetten zonder eerst via `p=none` en `rua=mailto:dmarc@example.nl` te inventariseren welke applicaties en SaaS-diensten namens het domein mailen.

## Controle achteraf

- Controleer met `dig +short TXT _dmarc.example.nl` dat een geldig DMARC-record met `rua=`-rapportageadres actief is.
- Verifieer dat de applicatie of mailprovider een bounce-webhook of suppression list gebruikt om `550 5.1.1`-adressen automatisch uit toekomstige mailings te halen.
- Controleer bij een testverzending naar een externe mailbox dat `spf=pass`, `dkim=pass` en `dmarc=pass` alle drie in `Authentication-Results` staan.

---
id: appdb-comm-push-notificaties-webpush-fcm
title: Pushnotificaties en e-mailwachtrijen ontkoppelen in web- en mobiele applicaties
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je pushnotificaties via Web Push (VAPID) en Firebase Cloud Messaging (FCM) asynchroon ontkoppelt via een message queue om vertraging en dataverlies in applicaties te voorkomen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Web Push, VAPID, FCM, Redis, Message Queue]
tags: [push-notificaties, webpush, vapid, fcm, message-queue, worker, asynchroon, retry, notificaties, architectuur]
wp: [P2-K1-W1, P2-K1-W3]
related: [applicatie-achtergrondtaken-workers-wachtrijen-beheer, applicatie-webhook-retries-idempotency-key, http-statuscodes-rest]
status: practice
errorcodes: []
source: RFC 8292 VAPID & Firebase Documentation | https://datatracker.ietf.org/doc/html/rfc8292 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een web- of API-server direct tijdens een HTTP-request pushnotificaties of e-mails verstuurt naar externe diensten zoals FCM, APNs of een SMTP-server, vertraagt elke netwerkhapering de gebruikersinterface en gaan meldingen verloren bij een time-out. Door notificaties te ontkoppelen via een wachtrij en achtergrondworkers blijft de applicatie snel, schaalbaar en veerkrachtig.

## Werking en kernbegrippen

Bij een gebeurtenis (bijvoorbeeld een nieuwe bestelling of chatbericht) schrijft de applicatie alleen een compacte notificatietaak naar een wachtrij (zoals Redis, RabbitMQ of een database-outbox) en geeft direct `200 OK` of `202 Accepted` terug aan de gebruiker. Gespecialiseerde workers lezen de wachtrij uit, routeren het bericht naar het juiste kanaal (Web Push, FCM, e-mail) en verwerken foutcodes zoals verlopen apparaattokens.

| Kanaal / protocol | Authenticatie | Belangrijke kenmerken | Typische foutafhandeling |
| --- | --- | --- | --- |
| Web Push (browsers) | VAPID-sleutelpaar (ECDSA P-256) | Werkt via browser-pushservice met Service Worker | `404` of `410 Gone`: abonnement verwijderen uit database |
| FCM HTTP v1 API | OAuth 2.0 Service Account | Levert aan Android, iOS (via APNs) en web | `UNREGISTERED`: device-token ongeldig verklaren |
| E-mail (SMTP / API) | SASL / API-sleutel | Geschikt voor rijke inhoud en langere bewaartijd | `4xx`: retry met backoff; `5xx`: suppression list |
| Dead-Letter Queue (DLQ) | Intern in broker | Vangt taken op na maximaal aantal mislukte pogingen | Monitoring-alert en handmatige inspectie |

## Configuratie en commando's

Een compacte, idempotente notificatie-payload in JSON bevat altijd een unieke `notification_id`, een kanaaltype en het doelobject, zonder onnodig grote bijlagen in de broker op te slaan.

```json
{
  "notification_id": "ntf_01JFD8X2K9M4P7Q1",
  "user_id": 4821,
  "channels": ["webpush", "fcm", "email"],
  "template": "order_shipped",
  "data": {
    "order_number": "ORD-2026-1042",
    "tracking_url": "https://app.example.nl/orders/ORD-2026-1042"
  },
  "created_at": "2026-12-09T11:30:00Z"
}
```

Genereer voor Web Push een VAPID-sleutelpaar (één publieke sleutel voor de browserclient en één privésleutel voor de worker) met OpenSSL of de officiële `web-push` CLI.

```bash change
npx --yes web-push generate-vapid-keys --json
```

Bewaar de privésleutel uitsluitend als geheim in de worker-omgeving (nooit in de frontend-code) en configureer aparte wachtrijen voor tijdskritische pushberichten en bulk-e-mails.

```yaml
# Voorbeeld van prioriteitswachtrijen in een worker-configuratie
queues:
  notifications_high:
    concurrency: 8
    max_retries: 5
    backoff: exponential
  notifications_bulk_email:
    concurrency: 2
    max_retries: 3
    backoff: exponential
```

## Voorbeeld

Wanneer een notificatieworker een verlopen browser-subscription tegenkomt, ruimt hij het abonnement direct op in plaats van de taak eindeloos opnieuw te proberen:

```text output
2026-12-09T11:30:01Z INFO  worker=push-01 id=ntf_01JFD8X2K9M4P7Q1 channel=fcm status=200 delivered=true
2026-12-09T11:30:01Z WARN  worker=push-01 id=ntf_01JFD8X2K9M4P7Q1 channel=webpush status=410 action=delete_subscription endpoint_hash=9f81c2
2026-12-09T11:30:02Z INFO  worker=mail-01 id=ntf_01JFD8X2K9M4P7Q1 channel=email status=250 queued_on_relay=true
```

## Veelvoorkomende fouten

- Pushberichten en nieuwsbrieven in dezelfde wachtrij plaatsen, waardoor een bulkmailing van 50.000 e-mails een tweefactor-melding of wachtwoordreset minutenlang ophoudt.
- Verlopen Web Push-endpoints (`410 Gone`) of ongeldige FCM-tokens (`UNREGISTERED`) niet opschonen, waardoor workers steeds meer dode adressen aanroepen.
- Geen idempotency-controle gebruiken bij retries, waardoor gebruikers bij een tijdelijke netwerkfout dezelfde pushnotificatie drie keer ontvangen.
- Gevoelige persoonsgegevens direct in de zichtbare push-payload plaatsen terwijl meldingen op een vergrendeld telefoonscherm worden getoond.

## Controle achteraf

- Controleer in de applicatielogs dat HTTP-endpoints binnen enkele tientallen milliseconden antwoorden terwijl workers de daadwerkelijke verzending asynchroon afhandelen.
- Monitor de wachtrijlengte en het aantal berichten in de Dead-Letter Queue (DLQ) om haperende externe pushdiensten direct op te merken.
- Test met een ingetrokken browsertoestemming dat een `410 Gone`-respons het abonnement netjes uit de database verwijdert.

---
id: appdb-comm-ftp-sftp-ftps-applicatiekoppeling
title: Bestandsuitwisseling van applicaties migreren van onveilig FTP naar SFTP of HTTPS API
category: applicaties-databases
subcategory: API en Integratie
description: Legt uit waarom klassiek FTP onveilig is voor applicatiekoppelingen en hoe je geautomatiseerde bestandsuitwisseling migreert naar chrooted SFTP met SSH-sleutels of een HTTPS-upload-API.
kind: procedure
platform: Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [SFTP, OpenSSH, FTPS, HTTPS API, Linux]
tags: [ftp, sftp, ftps, openssh, chroot, ssh-keys, bestandsuitwisseling, https-api, migratie, beveiliging]
wp: [P2-K2-W1, P2-K1-W3]
related: [applicatie-bestandsuploads-veilig-afhandelen-opslag, http-statuscodes-rest, appdb-comm-cron-systemd-timers-applicatietaken]
status: practice
errorcodes: []
source: OpenSSH Manual Pages | https://man.openbsd.org/sshd_config | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel oudere ERP-, loon- en magazijnkoppelingen wisselen CSV- of XML-bestanden nog uit via klassiek FTP op poort 21. Omdat FTP zowel inloggegevens als bestandsinhoud onversleuteld verstuurt en lastig achter firewalls werkt door aparte datapoorten, migreer je zulke koppelingen naar SFTP (via OpenSSH met chroot en sleutelauthenticatie) of — bij moderne integraties — een HTTPS REST-API.

## Werking en kernbegrippen

Bij het vervangen van FTP zijn er drie gangbare opvolgers: **SFTP** (SSH File Transfer Protocol over één enkele TCP-poort `22`), **FTPS** (klassiek FTP met TLS, nog steeds met complexe passieve poortranges) en een **HTTPS API** (bijvoorbeeld met Bearer-token of mTLS en directe validatie tijdens upload). Voor batchbestanden zonder API-ondersteuning is SFTP de meest stabiele en firewallvriendelijke keuze.

| Protocol | Poort(en) | Versleuteling | Authenticatie | Firewall & geschiktheid |
| --- | --- | --- | --- | --- |
| FTP (verouderd) | `21` + dynamische datapoorten | Geen (plat tekst) | Wachtwoord in platte tekst | Af te raden; gevoelig voor onderschepping |
| FTPS | `21` / `990` + passieve poortrange | TLS | Wachtwoord of clientcertificaat | Lastig achter NAT/firewalls; alleen voor legacy |
| SFTP | Alleen `22` (of aangepast) | SSH (volledig) | SSH-sleutelpaar (Ed25519) | Eenvoudig te beveiligen met `ChrootDirectory` |
| HTTPS API | `443` | TLS 1.2 / 1.3 | OAuth 2.0 / API-token / mTLS | Beste keuze voor directe validatie en statuscodes |

## Configuratie en commando's

Maak een geïsoleerde SFTP-groep en een applicatieaccount aan zonder interactieve shell, en richt een strikte chroot-map in. Let op: de chroot-rootmap moet eigendom zijn van `root:root` met rechten `0755`, terwijl een onderliggende map (`inbox`) schrijfbaar is voor het integratieaccount.

```bash change
sudo groupadd -f sftp-integrations
sudo useradd -m -g sftp-integrations -s /usr/sbin/nologin erp_sync_user

sudo mkdir -p /srv/sftp/erp_sync_user/inbox /srv/sftp/erp_sync_user/.ssh
sudo chown root:root /srv/sftp/erp_sync_user
sudo chmod 0755 /srv/sftp/erp_sync_user
sudo chown erp_sync_user:sftp-integrations /srv/sftp/erp_sync_user/inbox
sudo chmod 0750 /srv/sftp/erp_sync_user/inbox
```

Plaats de publieke Ed25519-sleutel van de externe applicatie in `/home/erp_sync_user/.ssh/authorized_keys` (of het pad uit `AuthorizedKeysFile`) en voeg onderaan `/etc/ssh/sshd_config` (of een drop-in onder `/etc/ssh/sshd_config.d/90-sftp.conf`) het `Match`-blok toe.

```ini change
# /etc/ssh/sshd_config.d/90-sftp.conf
Match Group sftp-integrations
    ChrootDirectory /srv/sftp/%u
    ForceCommand internal-sftp
    PasswordAuthentication no
    AllowTcpForwarding no
    X11Forwarding no
    PermitTunnel no
```

Valideer de SSH-configuratie voordat je de daemon herlaadt en test vervolgens een geautomatiseerde upload (met tijdelijke bestandsnaam en atomaire `rename` zodat een verwerkend script nooit een half geschreven bestand leest).

```bash change
sudo sshd -t
sudo systemctl reload ssh
```

```bash safe
sftp -i ~/.ssh/erp_sync_ed25519 -o BatchMode=yes erp_sync_user@sftp.example.nl << 'EOF'
cd inbox
put orders_20261209.csv orders_20261209.csv.tmp
rename orders_20261209.csv.tmp orders_20261209.csv
ls -l
EOF
```

Als de ontvangende applicatie een moderne HTTPS API aanbiedt, vervang je het batch-script liever door een geauthenticeerde HTTP-upload met directe foutcontrole.

```bash safe
curl --fail-with-body -X POST https://api.example.nl/v1/imports/orders \
  -H "Authorization: Bearer <api-token>" \
  -H "Content-Type: text/csv" \
  --data-binary @orders_20261209.csv
```

## Voorbeeld

Een geslaagde SFTP-batchupload toont de atomaire hernoeming en de definitieve bestandsgrootte in de chroot-map:

```text output
sftp> cd inbox
sftp> put orders_20261209.csv orders_20261209.csv.tmp
Uploading orders_20261209.csv to /inbox/orders_20261209.csv.tmp
orders_20261209.csv                           100%   48KB   1.8MB/s   00:00
sftp> rename orders_20261209.csv.tmp orders_20261209.csv
sftp> ls -l
-rw-r-----    1 erp_sync_user sftp-integrations    49152 Dec  9 12:05 orders_20261209.csv
```

## Veelvoorkomende fouten

- De chroot-map `/srv/sftp/erp_sync_user` eigendom maken van `erp_sync_user` in plaats van `root`, waardoor OpenSSH de verbinding weigert met `bad ownership or modes for chroot directory`.
- Bestanden rechtstreeks onder hun definitieve `.csv`-naam uploaden terwijl een cronjob elke minuut scant, waardoor het script onvolledige bestanden inleest.
- Host-key verificatie uitschakelen (`StrictHostKeyChecking=no`) in productiescripts in plaats van de publieke host-key vooraf vast te leggen in `known_hosts`.
- Na de migratie naar SFTP vergeten de oude FTP-daemon (`vsftpd`/`proftpd`) te stoppen en poort 21 in de firewall te sluiten.

## Controle achteraf

- Controleer dat een reguliere SSH-sessie (`ssh erp_sync_user@sftp.example.nl`) wordt geweigerd met `This service allows sftp connections only`.
- Verifieer met `ss -tlnp | grep :21` dat er geen onversleutelde FTP-service meer actief is.
- Controleer in `/var/log/auth.log` dat de login via `Accepted publickey` en `internal-sftp` verloopt.

---
id: appdb-comm-mqtt-broker-mosquitto-iot
title: Eclipse Mosquitto MQTT-broker configureren met topics, QoS-niveaus en TLS voor IoT-applicaties
category: applicaties-databases
subcategory: Messaging
description: Legt uit hoe je Eclipse Mosquitto veilig configureert met authenticatie, topic-ACL's, QoS-niveaus en TLS-versleuteling voor betrouwbare communicatie tussen IoT-apparaten en backend-applicaties.
kind: procedure
platform: Linux / Mosquitto
difficulty: gemiddeld
tech: [MQTT, Eclipse Mosquitto, TLS, IoT, Linux]
tags: [mqtt, mosquitto, iot, broker, topics, qos, acl, tls, pub-sub, messaging]
wp: [P2-K1-W1, P2-K2-W1]
related: [applicatie-achtergrondtaken-workers-wachtrijen-beheer, docker-compose-applicatiestack, applicatie-systemd-service-omgevingsbestanden-env]
status: practice
errorcodes: []
source: Eclipse Mosquitto Documentation | https://mosquitto.org/man/mosquitto-conf-5.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

IoT-sensoren, laadpalen en gebouwbeheersystemen sturen continu kleine meetberichten over wisselende netwerkverbindingen. Met Eclipse Mosquitto als lichtgewicht MQTT-broker koppel je apparaten en backend-applicaties via het publish/subscribe-patroon, waarbij TLS, gebruikersauthenticatie en topic-ACL's voorkomen dat een gecompromitteerde sensor andermans data leest of vervalst.

## Werking en kernbegrippen

MQTT organiseert berichten in hiërarchische **topics** zoals `fabriek/hal1/sensor04/temperatuur`. Clients abonneren zich op exacte paden of wildcards (`+` voor één niveau, `#` voor alle onderliggende niveaus). Per bericht kies je een **Quality of Service (QoS)**-niveau en optioneel de **Retained**-vlag (waarbij de broker het laatst bekende bericht bewaart voor nieuwe abonnees).

| QoS-niveau | Garantie | Overhead | Typisch gebruik |
| --- | --- | --- | --- |
| `QoS 0` | At most once (fire-and-forget) | Laagst (1 pakket) | Frequente sensormetingen waar één gemiste waarde niet erg is |
| `QoS 1` | At least once (met PUBACK) | Gemiddeld | Statusmeldingen en alerts; ontvanger moet dubbele berichten aankunnen |
| `QoS 2` | Exactly once (4-weg handshake) | Hoogst | Kritieke commando's of facturatie-events waarbij duplicaten verboden zijn |

## Configuratie en commando's

Installeer Mosquitto en de client-tools op een Linux-server en maak accounts aan voor een sensor en een backend-consumer.

```bash change
sudo apt-get update
sudo apt-get install -y mosquitto mosquitto-clients

sudo mosquitto_passwd -c -b /etc/mosquitto/passwd sensor_hal1 <sensor-wachtwoord>
sudo mosquitto_passwd -b /etc/mosquitto/passwd backend_ingest <backend-wachtwoord>
sudo chown root:mosquitto /etc/mosquitto/passwd
sudo chmod 0640 /etc/mosquitto/passwd
```

Definieer strikte topic-rechten in `/etc/mosquitto/aclfile` zodat elke sensor uitsluitend naar zijn eigen topic mag schrijven en alleen de backend alle metingen mag uitlezen.

```ini change
# /etc/mosquitto/aclfile
user sensor_hal1
topic write fabriek/hal1/+/telemetrie

user backend_ingest
topic read fabriek/#
```

Configureer een versleutelde listener op poort `8883` in `/etc/mosquitto/conf.d/secure-tls.conf` en schakel anonieme toegang uit.

```ini change
# /etc/mosquitto/conf.d/secure-tls.conf
allow_anonymous false
password_file /etc/mosquitto/passwd
acl_file /etc/mosquitto/aclfile

listener 8883
cafile /etc/mosquitto/certs/ca.crt
certfile /etc/mosquitto/certs/server.crt
keyfile /etc/mosquitto/certs/server.key
tls_version tlsv1.2
```

Herstart de broker en test met `mosquitto_sub` en `mosquitto_pub` over TLS met `QoS 1`.

```bash change
sudo systemctl restart mosquitto
```

```bash safe
# Terminal 1: backend abonneert zich op alle sensortopics
mosquitto_sub -h mqtt.example.nl -p 8883 \
  --cafile /etc/mosquitto/certs/ca.crt \
  -u backend_ingest -P '<backend-wachtwoord>' \
  -t 'fabriek/#' -q 1 -v

# Terminal 2: sensor publiceert een JSON-meting met QoS 1
mosquitto_pub -h mqtt.example.nl -p 8883 \
  --cafile /etc/mosquitto/certs/ca.crt \
  -u sensor_hal1 -P '<sensor-wachtwoord>' \
  -t 'fabriek/hal1/sensor04/telemetrie' -q 1 \
  -m '{"temp_c":21.4,"humidity":48}'
```

## Voorbeeld

De backend-subscriber ontvangt direct het topic gevolgd door de JSON-payload:

```text output
fabriek/hal1/sensor04/telemetrie {"temp_c":21.4,"humidity":48}
```

Wanneer `sensor_hal1` probeert te publiceren op `fabriek/hal2/sensor09/telemetrie` of te abonneren op `fabriek/#`, blokkeert de ACL dit stilzwijgend en verschijnt er een `Denied PUBLISH` of `Denied SUBSCRIBE`-melding in de brokerlog.

## Veelvoorkomende fouten

- `allow_anonymous true` laten staan in een testconfiguratie en die per ongeluk naar productie brengen, waardoor iedereen op het netwerk berichten kan meelezen of injecteren.
- Bestandsrechten op `server.key` of `/etc/mosquitto/passwd` alleen leesbaar maken voor `root` (`0600`), waardoor de `mosquitto`-gebruiker de bestanden bij het opstarten niet kan openen.
- Overal `QoS 2` gebruiken voor hoogfrequente sensordata, wat onnodig geheugen, bandbreedte en CPU op de broker verbruikt.
- De `retained`-vlag (`-r`) onbedoeld gebruiken op eenmalige commando-topics (zoals `deur/open`), waardoor een herstartend apparaat het oude commando nogmaals uitvoert.

## Controle achteraf

- Controleer met `ss -tlnp | grep 8883` dat Mosquitto op de TLS-poort luistert en dat onversleutelde poort `1883` niet extern openstaat.
- Verifieer met `mosquitto_pub` zonder `-u`/`-P` dat de broker de verbinding weigert (`Connection Refused: not authorised`).
- Controleer `journalctl -u mosquitto -n 30` op foutloze opstart- en certificaatmeldingen.

---
id: appdb-comm-caldav-carddav-imap-protocollen
title: Groepsagenda- en mailprotocollen (IMAP, CalDAV, CardDAV, JMAP) testen en troubleshooten
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe IMAP, CalDAV, CardDAV en JMAP technisch werken en hoe je verbindingen, authenticatie, DNS SRV-records en synchronisatiefouten gericht test vanaf de command-line.
kind: troubleshooting
platform: Linux / Platformonafhankelijk
difficulty: gemiddeld
tech: [IMAP, CalDAV, CardDAV, JMAP, TLS]
tags: [imap, caldav, carddav, jmap, webdav, openssl, curl, dns-srv, groupware, troubleshooting]
wp: [B1-K3-W1, P2-K1-W3]
related: [applicatie-smtp-verzending-app-wachtwoord-oauth, http-statuscodes-rest, appdb-mail-postfix-relay-smtp-configureren]
status: practice
errorcodes: []
source: RFC 9051 IMAP4rev2 & RFC 8620 JMAP | https://datatracker.ietf.org/doc/html/rfc9051 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Applicaties voor helpdesks, CRM-systemen en mobiele clients koppelen vaak aan mailboxes, agenda's en adresboeken via IMAP, CalDAV, CardDAV of het modernere JMAP. Wanneer synchronisatie faalt, geven eindgebruikersclients meestal vage meldingen zoals "Kan account niet verifiëren". Door de protocollen rechtstreeks met `openssl`, `curl` en `dig` te testen isoleer je binnen enkele minuten of het probleem in DNS, TLS, authenticatie of serverrechten zit.

## Werking en kernbegrippen

IMAP synchroniseert mappen en e-mails via een persistente TCP-verbinding, terwijl CalDAV (agenda's in iCalendar-formaat) en CardDAV (contacten in vCard-formaat) uitbreidingen zijn op HTTP/WebDAV met methoden zoals `PROPFIND` en `REPORT`. JMAP vervangt IMAP/SMTP door één moderne JSON-over-HTTPS-API zonder complexe stateful tekstprotocollen.

| Protocol | Standaardpoort | Transport | Auto-discovery | Belangrijkste taak |
| --- | --- | --- | --- | --- |
| IMAPS | `993` | TCP + TLS | `_imaps._tcp.<domein>` | Mappen en e-mails uitlezen en synchroniseren |
| CalDAV | `443` | HTTPS (WebDAV) | `_caldavs._tcp.<domein>` + `/.well-known/caldav` | Agenda's en afspraken (`.ics`) synchroniseren |
| CardDAV | `443` | HTTPS (WebDAV) | `_carddavs._tcp.<domein>` + `/.well-known/carddav` | Contactpersonen (`.vcf`) synchroniseren |
| JMAP | `443` | HTTPS (JSON) | `/.well-known/jmap` | Moderne snelle synchronisatie van mail, agenda en contacten |

## Diagnosecommando's

Controleer eerst de DNS SRV-records die clients gebruiken om automatisch het juiste serveradres en poortnummer te vinden.

```bash safe
dig +short SRV _imaps._tcp.example.nl
dig +short SRV _caldavs._tcp.example.nl
dig +short SRV _carddavs._tcp.example.nl
```

Test een IMAPS-verbinding en login direct via `openssl s_client` (gebruik `-crlf` zodat IMAP-commando's correct met CRLF eindigen).

```bash safe
openssl s_client -connect mail.example.nl:993 -servername mail.example.nl -crlf -quiet << 'EOF'
a1 LOGIN example_app_user "<wachtwoord>"
a2 LIST "" "*"
a3 LOGOUT
EOF
```

Test de CalDAV-discovery en `PROPFIND`-respons met `curl` om te verifiëren of de reverse proxy `/.well-known/caldav` en WebDAV-methoden correct doorlaat.

```bash safe
# Controleer well-known redirect (verwacht 301/302 naar /dav/ of /remote.php/dav/)
curl -sI https://dav.example.nl/.well-known/caldav

# Vraag de huidige gebruiker-principal op via WebDAV PROPFIND
curl -s -i -u 'example_app_user:<wachtwoord>' \
  -X PROPFIND \
  -H "Depth: 0" \
  -H "Content-Type: application/xml; charset=utf-8" \
  --data '<d:propfind xmlns:d="DAV:"><d:prop><d:current-user-principal/></d:prop></d:propfind>' \
  https://dav.example.nl/remote.php/dav/
```

Controleer bij een JMAP-server of het sessie-endpoint bereikbaar is en de juiste capabilities teruggeeft.

```bash safe
curl -s -u 'example_app_user:<wachtwoord>' https://mail.example.nl/.well-known/jmap | jq '{username, apiUrl, capabilities: (.capabilities | keys)}'
```

## Voorbeeld

Een correcte WebDAV `PROPFIND`-test op CalDAV geeft status `207 Multi-Status` met het pad naar de gebruiker-principal:

```text output
HTTP/2 207
content-type: application/xml; charset=utf-8

<?xml version="1.0"?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>/remote.php/dav/</d:href>
    <d:propstat>
      <d:prop>
        <d:current-user-principal>
          <d:href>/remote.php/dav/principals/users/example_app_user/</d:href>
        </d:current-user-principal>
      </d:prop>
      <d:status>HTTP/1.1 200 OK</d:status>
    </d:propstat>
  </d:response>
</d:multistatus>
```

## Veelvoorkomende fouten

- Een reverse proxy (zoals Nginx of een WAF) blokkeert WebDAV-methoden (`PROPFIND`, `REPORT`, `MKCOL`), waardoor clients een `405 Method Not Allowed` of `403 Forbidden` krijgen.
- De redirects voor `/.well-known/caldav` en `/.well-known/carddav` ontbreken, waardoor iOS- en macOS-clients de server niet automatisch kunnen configureren.
- Een integratie gebruikt het gewone wachtwoord terwijl de mailprovider moderne authenticatie (OAuth 2.0) of een app-wachtwoord vereist, wat resulteert in `a1 NO [AUTHENTICATIONFAILED]`.
- Een onvolledige TLS-certificaatketen (ontbrekend tussenliggend CA-certificaat) op poort `993`, waardoor browsers op poort `443` wel werken maar strikte IMAP-clients weigeren te verbinden.

## Controle achteraf

- Verifieer dat `openssl s_client -connect mail.example.nl:993` eindigt met `Verify return code: 0 (ok)`.
- Controleer dat `curl -sI https://dav.example.nl/.well-known/caldav` een `301` of `302` naar het juiste DAV-eindpunt teruggeeft.
- Bevestig dat `PROPFIND` met `Depth: 0` antwoordt met `HTTP/2 207` (of `HTTP/1.1 207`) zonder authenticatie- of proxyfouten.

---
id: appdb-comm-pdf-generatie-headless-chrome
title: PDF-facturen en rapporten stabiel genereren in applicaties met Gotenberg / headless Chromium
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je HTML-naar-PDF-generatie voor facturen en rapporten veilig en stabiel isoleert in een Gotenberg-container op basis van headless Chromium.
kind: procedure
platform: Linux / Docker
difficulty: gemiddeld
tech: [Gotenberg, Headless Chromium, Docker, REST API, PDF]
tags: [pdf-generatie, gotenberg, headless-chromium, html-naar-pdf, docker-compose, facturen, ssrf, geheugenlimiet, microservices, api]
wp: [P2-K1-W1, P2-K1-W3]
related: [docker-compose-applicatiestack, applicatie-achtergrondtaken-workers-wachtrijen-beheer, http-statuscodes-rest]
status: practice
errorcodes: []
source: Gotenberg Documentation | https://gotenberg.dev/docs/getting-started/introduction | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het direct starten van headless Chromium vanuit een webapplicatie leidt in productie vaak tot geheugenlekken, achterblijvende zombieprocessen en veiligheidsrisico's (zoals SSRF via kwaadaardige HTML-links). Door PDF-generatie onder te brengen in een geïsoleerde Gotenberg-service op een intern Docker-netwerk converteer je HTML en CSS naar strakke PDF-facturen en rapporten via een eenvoudige HTTP-API met harde geheugen- en timeout-grenzen.

## Werking en kernbegrippen

Gotenberg verpakt headless Chromium (en optioneel LibreOffice) in een stateless container met een ingebouwde HTTP-API. Je applicatie stuurt een `multipart/form-data`-verzoek met `index.html` (plus eventuele afbeeldingen, CSS of header/footer-HTML) naar `/forms/chromium/convert/html` en ontvangt direct de binaire PDF terug.

| Gotenberg-optie / limiet | Aanbevolen waarde | Doel |
| --- | --- | --- |
| `--api-timeout` | `30s` | Breek vastlopende render-taken automatisch af |
| `--chromium-disable-javascript` | `true` (voor facturen) | Voorkomt onnodige JS-uitvoering en verkleint aanvalsoppervlak |
| `--chromium-allow-list` | leeg of strikt intern domein | Voorkomt SSRF naar interne metadata- of beheer-IP's |
| `mem_limit` (Docker) | `1g` tot `2g` | Voorkomt dat één grote tabel de hele host-server uit geheugen drukt |
| `shm_size` (Docker) | `256m` | Voorkomt Chromium-crashes door te klein standaard `/dev/shm` (64 MB) |
| `printBackground` (form-field) | `true` | Zorgt dat CSS-achtergrondkleuren van tabellen en badges worden meegenomen |

## Configuratie en commando's

Voeg Gotenberg toe aan `compose.yaml` op een intern netwerk zonder directe blootstelling op het publieke internet, met voldoende `/dev/shm`-geheugen en strikte Chromium-beperkingen.

```yaml
services:
  gotenberg:
    image: gotenberg/gotenberg:8
    container_name: app-gotenberg
    restart: unless-stopped
    command:
      - "gotenberg"
      - "--api-timeout=30s"
      - "--chromium-disable-javascript=true"
      - "--chromium-deny-list=^https?://(169\\.254\\.169\\.254|127\\.0\\.0\\.1|localhost).*"
    shm_size: 256m
    mem_limit: 1536m
    networks:
      - app_internal

networks:
  app_internal:
```

Start de service en test de PDF-generatie vanaf de host of een app-container door een eenvoudig HTML-factuurbestand naar het Chromium-endpoint te sturen.

```bash change
docker compose up -d gotenberg
```

```bash safe
cat << 'EOF' > /tmp/index.html
<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: sans-serif; font-size: 12pt; }
    h1 { color: #1b365d; }
  </style>
</head>
<body>
  <h1>Factuur 2026-1042</h1>
  <p>Totaalbedrag incl. btw: EUR 242,00</p>
</body>
</html>
EOF

docker compose exec -T gotenberg curl -sS http://127.0.0.1:3000/health
```

Vanuit de applicatiecontainer (op hetzelfde `app_internal`-netwerk) genereer je de PDF als volgt met A4-formaat en marges:

```bash safe
curl --fail-with-body -sS \
  --request POST http://gotenberg:3000/forms/chromium/convert/html \
  --form 'files=@/tmp/index.html' \
  --form 'paperWidth=8.27' \
  --form 'paperHeight=11.7' \
  --form 'marginTop=0.5' \
  --form 'marginBottom=0.5' \
  --form 'printBackground=true' \
  --output /tmp/factuur-2026-1042.pdf

file /tmp/factuur-2026-1042.pdf
```

## Voorbeeld

De healthcheck en het gegenereerde PDF-bestand bevestigen direct dat de Chromium-module gereed is en een geldige PDF oplevert:

```text output
{"status":"up","details":{"chromium":{"status":"up","timestamp":"2026-12-09T12:20:04.118Z"},"libreoffice":{"status":"up","timestamp":"2026-12-09T12:20:04.118Z"}}}
/tmp/factuur-2026-1042.pdf: PDF document, version 1.4, 1 page(s)
```

## Veelvoorkomende fouten

- `shm_size` op de Docker-standaard van 64 MB laten staan, waardoor Chromium bij grote meerpagina-rapporten crasht met `Page crashed` of `SIGBUS`.
- Ongefilterde gebruikersinvoer (HTML met `<iframe src="http://169.254.169.254/...">` of `file:///etc/passwd`) renderen zonder `--chromium-deny-list` of netwerkisolatie, wat leidt tot ernstige SSRF-lekken.
- PDF's met externe Google Fonts of CDN-afbeeldingen renderen vanuit een afgesloten netwerk, waardoor elke generatie 30 seconden blijft wachten op een time-out.
- Zware batchrapporten (bijvoorbeeld 500 maandfacturen) synchroon in één HTTP-request genereren in plaats van via een achtergrondworker.

## Controle achteraf

- Controleer met `docker compose ps gotenberg` en het `/health`-endpoint dat de `chromium`-module status `up` rapporteert.
- Controleer met `docker stats --no-stream app-gotenberg` dat het geheugengebruik na een piek weer terugzakt binnen de ingestelde `mem_limit`.
- Test met een bewuste poging naar `http://127.0.0.1` in een test-HTML dat de `--chromium-deny-list` interne verzoeken blokkeert.

---
id: appdb-comm-cron-systemd-timers-applicatietaken
title: Terugkerende applicatietaken veilig plannen met flock-locking tegen dubbele uitvoering
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je periodieke applicatietaken zoals synchronisaties en opschoonscripts veilig plant met systemd timers of cron en dubbele uitvoering voorkomt met flock-locking.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [systemd timers, cron, flock, Linux, Bash]
tags: [cron, systemd-timers, flock, file-locking, batchtaken, applicatiebeheer, overlap, logging, linux, scheduling]
wp: [P2-K1-W3, B1-K3-W2]
related: [applicatie-systemd-service-omgevingsbestanden-env, applicatie-achtergrondtaken-workers-wachtrijen-beheer, appdb-comm-ftp-sftp-ftps-applicatiekoppeling]
status: practice
errorcodes: []
source: util-linux flock & systemd.timer Manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Periodieke applicatietaken zoals factuurexports, ERP-synchronisaties of database-opschoonjobs draaien vaak elke 1 tot 5 minuten. Als één uitvoering door een trage API of grote batch langer duurt dan het interval, start cron blindelings een tweede exemplaar naast de eerste, met dubbele verwerking, database-locks of een overbelaste server als gevolg. Met `flock`-locking en `systemd timers` voorkom je overlap en houd je volledige logging per run.

## Werking en kernbegrippen

`flock` plaatst een exclusieve kernel-lock op een lockbestand (bijvoorbeeld `/run/lock/app-order-sync.lock`). Met de vlag `-n` (non-blocking) stopt een nieuw gestarte taak direct als de vorige nog bezig is. Omdat de Linux-kernel de lock automatisch vrijgeeft zodra het proces eindigt of crasht, blijven er geen vastgelopen "stale lockfiles" achter zoals bij handmatige PID-bestanden.

| Mechanisme | Overlap-beveiliging | Logging & status | Resource-limieten |
| --- | --- | --- | --- |
| Klassieke `cron` zonder lock | Geen; start blindelings parallel | Alleen mail of eigen omleiding (`>>`) | Geen ingebouwde limieten |
| `cron` + `flock -n` | Voorkomt overlap via kernel-lock | Handmatig logbestand nodig | Beperkt |
| `systemd.timer` + `oneshot` service | Ingebouwd (start pas weer na afloop) + `flock` voor handmatige runs | Automatisch in `journald` met exitcodes | Volledige cgroups (`MemoryMax`, `CPUQuota`) |

## Configuratie en commando's

Bij gebruik van klassieke `cron` wikkel je het applicatiecommando altijd in `/usr/bin/flock -n` met een expliciet pad en exitcode `0` (`-E 0`) wanneer een run netjes wordt overgeslagen omdat de vorige nog draait.

```ini change
# Fragment in /etc/cron.d/app-order-sync
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

*/5 * * * * appuser /usr/bin/flock -n -E 0 /run/lock/app-order-sync.lock /usr/local/bin/app-order-sync.sh >> /var/log/app-order-sync.log 2>&1
```

Op moderne Linux-servers verdienen een `systemd`-service en bijbehorende `systemd.timer` de voorkeur. Plaats de service-unit in `/etc/systemd/system/app-order-sync.service`.

```ini change
# /etc/systemd/system/app-order-sync.service
[Unit]
Description=Periodieke ERP-ordersynchronisatie
After=network-online.target

[Service]
Type=oneshot
User=appuser
Group=appuser
EnvironmentFile=/etc/default/app-order-sync
ExecStart=/usr/bin/flock -n -E 0 /run/lock/app-order-sync.lock /usr/local/bin/app-order-sync.sh
TimeoutStartSec=10min
MemoryMax=512M
```

Maak daarna de bijbehorende timer in `/etc/systemd/system/app-order-sync.timer` met `RandomizedDelaySec` om piekbelasting precies op de hele minuut te voorkomen.

```ini change
# /etc/systemd/system/app-order-sync.timer
[Unit]
Description=Timer voor ERP-ordersynchronisatie elke 5 minuten

[Timer]
OnCalendar=*:0/5
RandomizedDelaySec=15s
Persistent=true

[Install]
WantedBy=timers.target
```

Activeer de timer en bekijk de geplande en laatste uitvoeringen.

```bash change
sudo systemctl daemon-reload
sudo systemctl enable --now app-order-sync.timer
```

```bash safe
systemctl list-timers app-order-sync.timer
journalctl -u app-order-sync.service -n 20 --no-pager
```

## Voorbeeld

`systemctl list-timers` toont exact wanneer de taak voor het laatst draaide en wanneer de volgende uitvoering gepland staat:

```text output
NEXT                        LEFT          LAST                        PASSED       UNIT                 ACTIVATES
Wed 2026-12-09 12:35:08 CET 4min 12s left Wed 2026-12-09 12:30:11 CET 44s ago      app-order-sync.timer app-order-sync.service

1 timers listed.
```

## Veelvoorkomende fouten

- Een zelfgemaakt lockbestand (`touch /tmp/sync.lock` + `rm`) gebruiken in plaats van `flock`; als de server herstart of het script crasht blijft het bestand bestaan en draait de taak nooit meer.
- Het lockbestand in `/tmp` plaatsen op een systeem met `PrivateTmp=yes` in systemd, waardoor handmatige runs buiten systemd een andere `/tmp` zien en toch tegelijk kunnen starten; gebruik daarom `/run/lock/` of een eigen gedeelde runtime-map.
- `TimeoutStartSec` weglaten bij een service die een externe API aanroept, waardoor een hangende TCP-verbinding de lock urenlang vasthoudt en nieuwe runs blokkeert.
- In `/etc/cron.d/` geen gebruikersnaam tussen het tijdschema en het commando zetten (verplicht in `/etc/cron.d/`, verboden in `crontab -e`), waardoor cron de regel stilzwijgend negeert.

## Controle achteraf

- Test de lock expliciet door het script handmatig in twee terminals tegelijk te starten met `flock -n /run/lock/app-order-sync.lock ...` en bevestig dat de tweede direct stopt.
- Controleer met `systemctl status app-order-sync.timer` dat de timer `active (waiting)` is.
- Verifieer in `journalctl -u app-order-sync.service` dat elke run met `Deactivated successfully` eindigt en dat foutmeldingen zichtbaar worden gelogd.
