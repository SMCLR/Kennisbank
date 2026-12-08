---
id: security-supply-chain-aanvallen-beperken
title: Supply-chain-aanvallen beperken in software en IT-leverketens
category: security
subcategory: Applicatiebeveiliging
description: Beperk risico's van gecompromitteerde softwarepakketten, afhankelijkheden en leveranciers met SBOM, hashverificatie en minimale rechten.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Security, SBOM, SHA-256, Package Management]
tags: [supply chain, toeleveringsketen, sbom, dependency, lockfile, hashverificatie, sha256, leveranciersrisico, softwarebeveiliging, typosquatting, package manager, patchbeheer]
wp: [P2-K2-W1, B1-K2-W2]
related: [cia-triad-least-privilege, pki-certificaten-uitleg, security-mtls-wederzijdse-tls-authenticatie, security-dns-filtering-sinkhole-bescherming]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Een supply-chain-aanval (aanval via de toeleveringsketen) misbruikt vertrouwde leveranciers, softwarebibliotheken, updateservers of beheertools om ongemerkt schadelijke code in een netwerk te krijgen. Met deze procedure beperk je als systeembeheerder de kans op besmetting en de mogelijke schade bij het installeren, bijwerken en beheren van software.

## Belangrijkste aanvalsvectoren en maatregelen
Omdat moderne systemen tientallen tot honderden externe pakketten gebruiken, is blind vertrouwen in bronnen en updates onveilig.

| Aanvalsvector | Omschrijving | Beheersmaatregel |
| --- | --- | --- |
| Gecompromitteerde update | Kwaadaardige code in een officiële software-update | Digitale handtekening en SHA-256 hash verifiëren, gefaseerd uitrollen |
| Typosquatting en dependency confusion | Kwaadaardig pakket met bijna identieke naam als een echt pakket | Interne registry, exacte versies en lockfiles afdwingen |
| Verouderde sub-afhankelijkheden | Kwetsbaarheid diep in een derde-partij bibliotheek | SBOM bijhouden en periodiek kwetsbaarheden scannen |
| Overmatige leveranciersrechten | Beheeraccount of RMM-tool met te brede netwerktoegang | Least privilege, netwerksegmentatie en verplichte MFA |
| Onveilige build- of installatiescripts | Automatische uitvoering van scripts tijdens pakketinstallatie | Lifecycle-scripts uitschakelen en geïsoleerde build-omgeving gebruiken |

## Stappenplan voor veilige software-inname

### 1. Integriteit en herkomst controleren
Download installatiebestanden uitsluitend vanaf officiële leveranciersbronnen over HTTPS en vergelijk altijd de gepubliceerde cryptografische hash of GPG-handtekening voordat je iets uitvoert.

```bash safe
# Controleer SHA-256 checksum van een gedownload installatiepakket
sha256sum -c software-2.4.1.tar.gz.sha256

# Controleer GPG-handtekening van een pakket of manifest
gpg --verify software-2.4.1.tar.gz.asc software-2.4.1.tar.gz
```

### 2. Afhankelijkheden vastzetten en inventariseren (SBOM)
Gebruik lockfiles met integriteitshashes zodat op elke server exact dezelfde pakketversie wordt geïnstalleerd. Houd een Software Bill of Materials (SBOM) bij in CycloneDX- of SPDX-formaat zodat je bij een nieuwe CVE binnen minuten weet welke servers geraakt zijn.

```bash safe
# Installeer Node-afhankelijkheden strikt volgens lockfile zonder installatiescripts
npm ci --ignore-scripts

# Controleer bekende kwetsbaarheden en genereer een eenvoudige afhankelijkheidslijst
npm audit --audit-level=high
dpkg-query -W -f='${Package}=${Version}\n' > sbom-packages.txt
```

### 3. Uitrolbeleid en leverancierstoegang beperken
Rol nieuwe updates altijd eerst uit op een test- of acceptatiesysteem (ring-deployment) en monitor afwijkend uitgaand netwerkverkeer. Beperk externe leveranciersaccounts tot specifieke beheertijden (Just-in-Time) en schakel onnodige uitgaande verbindingen op servers uit.

```ini safe
# Voorbeeldbeleid voor interne pakket- en updatebeheer (policy.ini)
[package_intake]
require_signature = true
require_sha256_match = true
allow_public_registries_on_prod = false
staging_soak_hours = 48

[vendor_access]
require_phishing_resistant_mfa = true
just_in_time_approval = true
restrict_to_jump_host = true
```

## Voorbeeld
Controle van een releasebestand en een lockfile-audit voordat een update naar productie gaat:

```text output
$ sha256sum -c agent-3.2.0-linux.tar.gz.sha256
agent-3.2.0-linux.tar.gz: OK

$ gpg --verify agent-3.2.0-linux.tar.gz.asc agent-3.2.0-linux.tar.gz
gpg: Good signature from "Vendor Release Signing Key <release@leverancier.example>" [full]
Primary key fingerprint: 4A1C 90F2 8B31 E744 2109  9C3D 11AA 7742 5E88 0B12

$ npm audit --audit-level=high
found 0 vulnerabilities
```

## Veelvoorkomende fouten
- **Checksum van dezelfde onbeveiligde pagina vertrouwen zonder handtekening**: Als een webserver is gehackt, kan de aanvaller zowel het bestand als de platte checksum aanpassen; verifieer daarom bij voorkeur met een bekende publieke GPG-sleutel of code-signing-certificaat.
- **Direct op productie updaten zonder testfase**: Een besmette update raakt dan direct alle systemen tegelijk zonder herstelmarge.
- **Geen overzicht van geïnstalleerde componenten (SBOM)**: Bij een grote kwetsbaarheid zoals in een logging- of compressiebibliotheek kost het uren of dagen om getroffen hosts te vinden.
- **Permanente beheerrechten voor externe leveranciers**: Een gelekt wachtwoord of gehackte beheertool bij de leverancier geeft direct volledige toegang tot het eigen netwerk.

## Controle achteraf
- Verifieer dat voor kritieke servers een actuele SBOM of pakketinventarisatie beschikbaar is.
- Controleer in de firewall- en proxylogs of productieservers alleen toegestane interne of goedgekeurde updatebronnen benaderen.
- Test of een pakket met gewijzigde hash of ontbrekende handtekening daadwerkelijk wordt geweigerd in het installatieproces.
- Controleer periodiek de leveranciersaccounts en trek inactieve toegang direct in.
---
id: security-passkeys-fido2-webauthn-beheer
title: Passkeys, FIDO2 en WebAuthn beheren als phishingbestendige MFA
category: security
subcategory: Authenticatie
description: Implementeer en beheer phishingbestendige aanmelding met FIDO2-beveiligingssleutels en passkeys op basis van publieke-sleutelcryptografie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, FIDO2, WebAuthn, MFA, Passkeys]
tags: [passkeys, fido2, webauthn, ctap2, phishingbestendig, mfa, wachtwoordloos, passwordless, hardware token, beveiligingssleutel, authenticatie, attestation]
wp: [P2-K2-W1, P2-K1-W1]
related: [mfa-authenticatie, pki-certificaten-uitleg, cia-triad-least-privilege, security-mtls-wederzijdse-tls-authenticatie]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Traditionele tweefactorauthenticatie zoals sms-codes, TOTP-codes en pushmeldingen kan worden onderschept via Adversary-in-the-Middle (AiTM) phishingproxies of MFA-moeheid. Met FIDO2, WebAuthn en passkeys richt je cryptografisch phishingbestendige authenticatie in voor beheerders en eindgebruikers.

## Hoe FIDO2, WebAuthn en passkeys samenwerken
FIDO2 bestaat uit twee open standaarden: **WebAuthn** (communicatie tussen browser of besturingssysteem en de website of Identity Provider) en **CTAP2** (communicatie tussen het apparaat en een externe USB- of NFC-beveiligingssleutel). Bij registratie maakt de authenticator een uniek sleutelpaar aan voor één specifiek domein (Relying Party ID). De privésleutel verlaat de veilige hardware of kluis nooit; de server ontvangt alleen de publieke sleutel.

| Type authenticator | Opslag van privésleutel | Sterke punten | Aandachtspunt voor beheer |
| --- | --- | --- | --- |
| Hardware security key (device-bound) | Fysieke FIDO2-sleutel (USB/NFC) | Hoogste zekerheid, geschikt voor beheerders en gedeelde werkplekken | Altijd tweede reservesleutel uitgeven tegen verlies |
| Platform-passkey (device-bound) | TPM of Secure Enclave van één apparaat | Geen extra hardware nodig, snel via biometrie of PIN | Bij defect apparaat is herstelprocedure nodig |
| Gesynchroniseerde passkey | Versleutelde wachtwoordkluis of cloudaccount | Gebruiksvriendelijk op meerdere apparaten van één gebruiker | Beleidsmatig vaak beperkt voor hoog-geprivilegieerde beheeraccounts |

## Stappenplan voor invoering en beheer

### 1. Authenticatiebeleid opstellen
Bepaal eerst voor welke gebruikersgroepen hardwaregebonden sleutels verplicht zijn (zoals Global Admins, domeinbeheerders en VPN-beheerders) en waar gesynchroniseerde passkeys zijn toegestaan. Stel daarnaast eisen aan gebruikersverificatie (User Verification: PIN of biometrie) en AAGUID-allowlisting als alleen goedgekeurde hardwaremodellen mogen worden geregistreerd.

```ini safe
# Voorbeeldbeleid voor FIDO2 / Passkey-registratie in Identity Provider
[fido2_policy]
enforce_for_admins = true
user_verification = required
attestation_enforcement = true
allow_synced_passkeys_for_admins = false
min_registered_keys_per_admin = 2
fallback_sms_or_totp_for_admins = disabled
```

### 2. Beveiligingssleutels voorbereiden en controleren
Controleer voor uitgifte de firmware, configureer een PIN-beleid en verifieer op Linux- of beheerwerkstations met `fido2-token` of de sleutel correct wordt herkend.

```bash safe
# Beschikbare FIDO2-apparaten opsommen
fido2-token -L

# Eigenschappen en ondersteunde opties (zoals rk en uv) opvragen
fido2-token -I /dev/hidraw0

# FIDO2-sleutel gebruiken voor phishingbestendige SSH-sleutel (OpenSSH 8.2+)
ssh-keygen -t ed25519-sk -O resident -O verify-required -C "beheerder@organisatie.nl"
```

### 3. Noodherstel en levenscyclus regelen
Een veilige uitrol faalt als gebruikers zich buitensluiten of oude sleutels actief blijven. Gebruik daarom een vaste checklist voor uitgifte, verlies en uitdiensttreding:

```text safe
1. Registreer per beheerder minimaal 2 fysieke FIDO2-sleutels (primair + kluisbackup).
2. Gebruik een tijdgebonden Temporary Access Pass (TAP) voor eerste registratie na identiteitscontrole.
3. Bewaar break-glass noodaccounts los van normale werkstations met aparte hardware-sleutels in een fysieke kluis.
4. Trek bij verlies of uitdiensttreding de specifieke FIDO2-credential direct in bij de Identity Provider.
```

## Voorbeeld
Uitvoer van een apparaatcontrole en het aanmaken van een hardwaregebonden SSH-sleutel op een beheerwerkstation:

```text output
$ fido2-token -L
/dev/hidraw0: vendor=0x1050, product=0x0407 (Yubico YubiKey OTP+FIDO+CCID)

$ fido2-token -I /dev/hidraw0
proto: 0x02
version strings: U2F_V2, FIDO_2_0, FIDO_2_1
options: rk, up, uv, clientPin, credMgmt
maxmsgsize: 1200

$ ssh-keygen -t ed25519-sk -O resident -O verify-required -C "beheerder@organisatie.nl"
Generating public/private ed25519-sk key pair.
You may need to touch your authenticator to authorize key generation.
Enter PIN for authenticator:
Your identification has been saved in /home/beheerder/.ssh/id_ed25519_sk
```

## Veelvoorkomende fouten
- **Zwakke terugvalmethode actief laten**: Als beheerders naast FIDO2 nog steeds met sms of een zwak wachtwoord kunnen inloggen, omzeilt een aanvaller de passkey via downgrade-phishing.
- **Slechts één fysieke sleutel uitgeven**: Bij verlies of schade ontstaat direct een blokkade en wordt vaak haastig een onveilige uitzondering gemaakt.
- **User Verification uitschakelen**: Zonder PIN of biometrie volstaat het fysiek aanraken van een gestolen USB-sleutel voor aanmelding.
- **Vergeten van Relying Party domeinbeheer**: Bij verkeerde configuratie van domeinnaam of subdomeinen weigert de browser de opgeslagen passkey terecht te gebruiken.

## Controle achteraf
- Test de aanmelding op het echte domein en controleer in de aanmeldlogs van de Identity Provider dat de authenticatiemethode als `FIDO2` of `Passkey` wordt geregistreerd.
- Verifieer dat de beheerder niet kan terugvallen op sms, spraakoproep of enkel wachtwoord.
- Test de inlog met de tweede (backup) sleutel voordat de primaire uitrol wordt afgesloten.
- Controleer dat een ingetrokken credential direct wordt geweigerd bij een nieuwe inlogpoging.
---
id: security-mtls-wederzijdse-tls-authenticatie
title: Wederzijdse TLS-authenticatie (mTLS) inrichten en controleren
category: security
subcategory: Netwerkbeveiliging
description: Beveilig service-naar-service en client-naar-server verkeer met mTLS door zowel server- als clientcertificaten cryptografisch te verifiëren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Security, mTLS, TLS, PKI, OpenSSL]
tags: [mtls, mutual tls, wederzijdse tls, clientcertificaat, pki, ca, openssl, zero trust, authenticatie, certificaatverificatie, nginx, api-beveiliging]
wp: [P2-K2-W1, B1-K2-W2]
related: [tls-certificaten-openssl, pki-certificaten-uitleg, zero-trust-netwerksegmentatie-microsegmentatie, security-passkeys-fido2-webauthn-beheer]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Bij standaard TLS bewijst alleen de server zijn identiteit aan de client met een servercertificaat. Bij **mutual TLS (mTLS)** bewijst ook de client zijn identiteit aan de server met een eigen clientcertificaat. Hiermee voorkom je dat onbekende apparaten of niet-geautoriseerde applicaties verbinding maken met interne API's, beheerportalen of microservices, een kernbouwsteen van Zero Trust.

## Verschil tussen standaard TLS en mTLS
De versleuteling tijdens het transport is gelijk, maar de TLS-handshake bevat bij mTLS extra stappen waarin de server om een clientcertificaat vraagt en dit controleert tegen een vertrouwde interne Certificate Authority (CA).

| Eigenschap | Standaard TLS (eenrichting) | Wederzijdse TLS (mTLS) |
| --- | --- | --- |
| Identiteit server gecontroleerd | Ja, via servercertificaat | Ja, via servercertificaat |
| Identiteit client gecontroleerd op TLS-laag | Nee | Ja, via clientcertificaat en `CertificateVerify` |
| Typisch gebruik | Publieke websites en webshops | Interne API's, microservices, VPN, beheerinterfaces |
| Benodigde PKI | Publieke of interne CA voor servers | Eigen interne CA plus certificaatbeheer voor clients |
| Intrekking bij compromis | Servercertificaat intrekken | Clientcertificaat intrekken via CRL of OCSP |

## Stappenplan voor inrichting met OpenSSL en een reverse proxy

### 1. Clientcertificaat ondertekenen met interne CA
Maak voor elke client of dienst een uniek sleutelpaar en laat het Certificate Signing Request (CSR) ondertekenen door de interne CA met het juiste gebruiksdoel (`clientAuth`). Gebruik korte geldigheidsduren of geautomatiseerde vernieuwing.

```bash safe
# Privésleutel en CSR voor een API-client aanmaken
openssl genpkey -algorithm ED25519 -out client-api01.key
openssl req -new -key client-api01.key -subj "/CN=api-client-01/O=InterneIT" -out client-api01.csr

# Clientcertificaat ondertekenen met de interne CA (met clientAuth extensie)
openssl x509 -req -in client-api01.csr -CA internal-ca.crt -CAkey internal-ca.key \
  -CAcreateserial -out client-api01.crt -days 90 -extfile client-ext.cnf
```

### 2. Server configureren om clientcertificaten af te dwingen
Configureer de reverse proxy of applicatieserver zodat alleen clients met een geldig, niet-ingetrokken certificaat van de interne CA toegang krijgen.

```ini safe
# Voorbeeldfragment Nginx-configuratie voor verplichte mTLS
server {
    listen 443 ssl;
    server_name api.intern.example;

    ssl_protocols TLSv1.3 TLSv1.2;
    ssl_certificate /etc/ssl/server/api.crt;
    ssl_certificate_key /etc/ssl/server/api.key;

    ssl_client_certificate /etc/ssl/ca/internal-ca.crt;
    ssl_crl /etc/ssl/ca/internal-ca.crl;
    ssl_verify_client on;
    ssl_verify_depth 2;
}
```

### 3. Verbinding testen met en zonder clientcertificaat
Test altijd zowel het positieve scenario (geldig certificaat) als het negatieve scenario (geen of ongeldig certificaat).

```bash safe
# Test met geldig clientcertificaat en interne CA
curl --cacert internal-ca.crt --cert client-api01.crt --key client-api01.key \
  https://api.intern.example/health

# Controleer TLS-handshake en certificaatketen met OpenSSL
openssl s_client -connect api.intern.example:443 -CAfile internal-ca.crt \
  -cert client-api01.crt -key client-api01.key -brief
```

## Voorbeeld
Vergelijking tussen een geweigerde verbinding zonder clientcertificaat en een geslaagde mTLS-verbinding:

```text output
$ curl --cacert internal-ca.crt https://api.intern.example/health
HTTP/1.1 400 Bad Request
400 No required SSL certificate was sent

$ openssl s_client -connect api.intern.example:443 -CAfile internal-ca.crt -cert client-api01.crt -key client-api01.key -brief
CONNECTION ESTABLISHED
Protocol version: TLSv1.3
Ciphersuite: TLS_AES_256_GCM_SHA384
Peer certificate: CN = api.intern.example
Verification: OK

$ curl --cacert internal-ca.crt --cert client-api01.crt --key client-api01.key https://api.intern.example/health
{"status":"ok","client_dn":"CN=api-client-01,O=InterneIT"}
```

## Veelvoorkomende fouten
- **Publieke root-CA bundle instellen bij `ssl_client_certificate`**: Dan mag iedereen op internet met een geldig publiek certificaat inloggen. Gebruik altijd een strikte interne CA uitsluitend voor eigen clients.
- **Geen intrekkingscontrole (CRL/OCSP) configureren**: Een gestolen clientcertificaat blijft anders geldig tot de einddatum is verstreken.
- **Gedeelde clientcertificaten over meerdere servers**: Als één systeem gecompromitteerd raakt, kun je geen individueel apparaat blokkeren zonder alle andere diensten te verstoren.
- **Vergeten van tijdige certificaatrotatie**: Verlopen clientcertificaten veroorzaken plotselinge uitval van gekoppelde API's en achtergronddiensten.

## Controle achteraf
- Verifieer dat een aanvraag zonder clientcertificaat of met een certificaat van een andere CA direct wordt geweigerd.
- Controleer met `openssl x509 -in client-api01.crt -noout -text` of `Extended Key Usage` daadwerkelijk `TLS Web Client Authentication` bevat.
- Test of een op de CRL geplaatst clientcertificaat wordt geblokkeerd na herladen van de configuratie.
- Monitor vervaldatums van alle server- en clientcertificaten automatisch (bijvoorbeeld alarm vanaf 30 dagen voor verloop).
---
id: security-dns-filtering-sinkhole-bescherming
title: DNS-filtering en DNS-sinkholing inzetten tegen malware en phishing
category: security
subcategory: Netwerkbeveiliging
description: Blokkeer kwaadaardige domeinen en detecteer geïnfecteerde endpoints vroegtijdig met centrale DNS-filtering, RPZ-regels en een DNS-sinkhole.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, DNS, RPZ, Sinkhole]
tags: [dns filtering, dns sinkhole, rpz, response policy zone, malware, phishing, command and control, c2, exfiltratie, dns-beveiliging, threat intelligence, netwerkmonitoring]
wp: [P2-K2-W1, B1-K2-W2]
related: [zero-trust-netwerksegmentatie-microsegmentatie, cia-triad-least-privilege, security-supply-chain-aanvallen-beperken, security-data-loss-prevention-dlp-concept]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Bijna elke phishingcampagne, ransomware-uitbraak en malware-infectie gebruikt DNS om kwaadaardige domeinen op te zoeken voor downloads, Command-and-Control (C2) of datadiefstal. Met DNS-filtering blokkeer je bekende schadelijke domeinen al voordat een netwerkverbinding tot stand komt, en met een **DNS-sinkhole** spoor je direct op welk intern apparaat besmet is.

## Verschil tussen blokkeren (NXDOMAIN) en sinkholing
Een centrale interne DNS-resolver kan met Response Policy Zones (RPZ) of een beschermende DNS-dienst (Protective DNS) domeinaanvragen aanpassen op basis van threat intelligence.

| Actie op DNS-laag | Antwoord aan client | Effect op aanvaller | Voordeel voor beheerder |
| --- | --- | --- | --- |
| Toestaan | Echt extern IP-adres | Normale verbinding | Regulier verkeer werkt ongestoord |
| Blokkeren met `NXDOMAIN` | Domein bestaat niet | Malware krijgt geen IP-adres | Eenvoudig en snel, minimale belasting |
| Sinkholing | Intern sinkhole-IP (bijv. `10.250.0.10`) | Verkeer gaat naar interne valstrikserver | Direct zicht op exacte bron-IP en HTTP/TLS-verzoek |
| Domeincategorie filteren | Blokkeerpagina of `NXDOMAIN` | Nieuw geregistreerde phishingdomeinen geblokkeerd | Vermindert risico bij onbekende domeinen jonger dan 30 dagen |

## Stappenplan voor DNS-filtering en sinkhole-inrichting

### 1. Alle DNS-verkeer dwingen via interne resolvers
DNS-filtering werkt alleen als endpoints geen eigen externe DNS-servers (zoals `8.8.8.8` of ongecontroleerde DNS-over-HTTPS) gebruiken. Blokkeer uitgaande poort `53` (UDP/TCP) en `853` (DoT) voor werkstations en servers, en sta deze alleen toe voor de centrale DNS-resolvers.

### 2. RPZ-beleidszone met sinkhole configureren
In BIND9 of een vergelijkbare enterprise DNS-resolver kun je kwaadaardige domeinen omleiden naar een intern, geïsoleerd sinkhole-IP-adres. De sinkhole accepteert verbindingen maar stuurt niets door naar internet en logt elke poging naar het SIEM.

```ini safe
; Voorbeeld RPZ-zonebestand (rpz-security.db) voor BIND9
$TTL 60
@ IN SOA ns1.intern.example. hostmaster.intern.example. (
    2026120601 ; serial
    3600       ; refresh
    600        ; retry
    86400      ; expire
    60 )       ; minimum
  IN NS localhost.

; Bekend C2-domein omleiden naar interne sinkhole
c2-update.kwaadaardig.example      IN A 10.250.0.10
*.c2-update.kwaadaardig.example    IN A 10.250.0.10

; Phishingdomein direct blokkeren met NXDOMAIN
inlog-factuur-check.example        IN CNAME .
*.inlog-factuur-check.example      IN CNAME .
```

### 3. Werking testen en meldingen opvolgen
Test de resolver direct vanaf een client en controleer of zowel de DNS-querylog als de sinkhole-log het interne bron-IP-adres registreren.

```bash safe
# Test omleiding naar sinkhole via interne DNS-server
dig @10.10.0.5 c2-update.kwaadaardig.example +short

# Test blokkade met NXDOMAIN voor phishingdomein
dig @10.10.0.5 inlog-factuur-check.example

# Zoek recente sinkhole-treffers in de DNS-log
grep "rpz QNAME" /var/log/named/rpz.log | tail -n 5
```

## Voorbeeld
Resultaat van een sinkhole-test en de bijbehorende melding in de DNS-beveiligingslog:

```text output
$ dig @10.10.0.5 c2-update.kwaadaardig.example +short
10.250.0.10

$ dig @10.10.0.5 inlog-factuur-check.example | grep -E "status:|ANSWER:"
;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 48219
;; flags: qr rd ra; QUERY: 1, ANSWER: 0, AUTHORITY: 1, ADDITIONAL: 1

$ grep "rpz QNAME" /var/log/named/rpz.log | tail -n 2
06-Dec-2026 14:12:08.412 rpz: info: client 10.20.4.37#51902: rpz QNAME Local-Data rewrite c2-update.kwaadaardig.example via rpz-security
06-Dec-2026 14:12:09.105 rpz: info: client 10.20.4.37#51944: rpz QNAME NXDOMAIN rewrite inlog-factuur-check.example via rpz-security
```

## Veelvoorkomende fouten
- **Uitgaande DNS op de firewall open laten staan**: Malware of browsers met DNS-over-HTTPS omzeilen de interne resolver eenvoudig als directe uitgaande DNS niet wordt geblokkeerd.
- **Alleen het IP van de interne DNS-forwarder loggen**: Als clients via een forwarder zonder client-subnet of eigen querylogging gaan, zie je wel dat een besmet domein is opgevraagd maar niet welk werkstation de aanvraag deed.
- **Verouderde blokkeerlijsten gebruiken**: Zonder automatische bijwerking van threat-feeds blijven nieuwe phishing- en C2-domeinen ongemerkt toegestaan.
- **Sinkhole-meldingen niet opvolgen**: Een treffer op een C2-sinkhole betekent meestal dat een endpoint al kwaadaardige software uitvoert en direct geïsoleerd moet worden.

## Controle achteraf
- Verifieer vanaf een testwerkstation dat directe DNS-aanvragen naar een externe resolver (`dig @1.1.1.1 example.com`) worden geblokkeerd door de firewall.
- Controleer dat een testdomein op de sinkhole-lijst het interne sinkhole-IP teruggeeft en een alert triggert met het exacte client-IP-adres.
- Verifieer dat de sinkhole-server in een geïsoleerd VLAN staat zonder uitgaande internettoegang.
- Controleer maandelijks op false positives en zorg voor een heldere meldroute voor gebruikers.
---
id: security-data-loss-prevention-dlp-concept
title: Data Loss Prevention (DLP) concept, beleidsregels en implementatie
category: security
subcategory: Gegevensbescherming
description: Voorkom onbedoeld of kwaadwillend lekken van gevoelige gegevens met classificatie, inhoudsinspectie en DLP-acties op endpoints, netwerk en cloud.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Security, DLP, Gegevensclassificatie, AVG]
tags: [dlp, data loss prevention, datalek, gegevensbescherming, classificatie, avg, gdpr, endpoint dlp, netwerk dlp, cloud dlp, bsn, gegevensbeveiliging]
wp: [P2-K2-W1, P2-K1-W1, B1-K2-W2]
related: [cia-triad-least-privilege, zero-trust-netwerksegmentatie-microsegmentatie, security-dns-filtering-sinkhole-bescherming, security-supply-chain-aanvallen-beperken]
status: general
errorcodes: []
source: NCSC-NL en NIST Cybersecurity-richtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel
Een groot deel van alle datalekken ontstaat niet door complexe hacks, maar door menselijke fouten zoals een verkeerd geadresseerde e-mail, een openbare cloudlink of een onversleutelde USB-stick. **Data Loss Prevention (DLP)** helpt organisaties gevoelige gegevens automatisch te herkennen, te monitoren en tegen ongeoorloofde verspreiding te beschermen, onder andere om te voldoen aan de AVG.

## De drie staten van data en typen DLP
DLP controleert gegevens op inhoud (zoals BSN-nummers, IBAN-rekeningen, wachtwoorden of classificatielabels) en op context (wie verstuurt wat, waarheen en via welk kanaal).

| Datastaat | Betekenis | DLP-component | Praktijkvoorbeeld |
| --- | --- | --- | --- |
| Data in use | Gegevens actief geopend op een werkstation | Endpoint DLP | Blokkeren van kopiëren naar USB-stick of plakken in publieke AI-chat |
| Data in motion | Gegevens onderweg over netwerk of e-mail | Network / Mail DLP | Waarschuwen of blokkeren bij e-mailen van Excel met BSN's naar extern domein |
| Data at rest | Gegevens opgeslagen op fileshares of in cloud | Storage / Cloud DLP | Automatisch detecteren van openbaar gedeelde mappen met persoonsgegevens |

## Opbouw van een DLP-beleidsregel
Een goed DLP-beleid begint nooit direct met hard blokkeren voor de hele organisatie, maar volgt een gecontroleerde opbouw: eerst classificeren, dan meten in auditmodus, daarna gebruikers waarschuwen (policy tips) en pas daarna blokkeren.

```ini safe
# Voorbeeld van een gestructureerde DLP-beleidsdefinitie
[policy_avg_persoonsgegevens]
scope = exchange_mail, sharepoint_cloud, managed_endpoints
match_sensitivity_labels = Vertrouwelijk, Zeer_Vertrouwelijk
match_patterns = NL_BSN, IBAN_ACCOUNT
min_match_count = 5
condition_destination = external_domain_or_removable_usb

# Gefaseerde handhaving: audit -> notify -> block
enforcement_mode = notify_with_override
require_business_justification = true
notify_security_team = true
```

## Detectietechnieken in DLP
Om het aantal valse meldingen (false positives) laag te houden, combineren DLP-oplossingen meerdere detectiemethoden:

```text safe
1. Reguliere expressies en controlecijfers: herkent patronen zoals IBAN of BSN inclusief elfproef.
2. Gevoeligheidslabels (metadata): herkent documenten die als "Vertrouwelijk" of "Intern" zijn gelabeld.
3. Exact Data Match (EDM): vergelijkt hashes van specifieke klant- of leerlingrecords zonder ruwe data te kopiëren.
4. Contextregels: combineert inhoud met afzender, ontvangerdomein, bestandstype en vertrouwensniveau van het apparaat.
```

## Voorbeeld
Simulatie van een DLP-gebeurtenis in de log wanneer een medewerker een bestand met persoonsgegevens naar een privé-e-mailadres probeert te sturen:

```text output
[2026-12-06T15:04:19Z] DLP_EVENT severity=HIGH action=BLOCKED
policy="policy_avg_persoonsgegevens"
channel="outbound_email"
user="j.devries@organisatie.example"
destination="jdevries.prive@webmail.example"
file="klantoverzicht-q4.xlsx"
matched_rules="NL_BSN (count=42, checksum=valid), Label=Vertrouwelijk"
user_notice="Verzending geblokkeerd: bestand bevat vertrouwelijke persoonsgegevens."
```

## Veelvoorkomende fouten
- **Direct in blokkeermodus starten zonder auditfase**: Legitieme bedrijfsprocessen lopen vast, waarna gebruikers schaduw-IT (zoals privételefoons of eigen cloudopslag) gaan gebruiken om DLP te omzeilen.
- **Geen gegevensclassificatie invoeren**: Zonder duidelijke labels zoals Openbaar, Intern en Vertrouwelijk weet noch de gebruiker noch het DLP-systeem welke bestanden extra bescherming nodig hebben.
- **Alleen op tekstpatronen vertrouwen**: Eenvoudige regex-regels op 9 cijfers veroorzaken veel false positives op order- of telefoonnummers als checksum- en contextcontrole ontbreken.
- **Vergeten dat DLP toegangsbeheer niet vervangt**: DLP is een extra vangnet; basismaatregelen zoals least privilege, schijfversleuteling en MFA blijven altijd noodzakelijk.

## Controle achteraf
- Test het DLP-beleid eerst in auditmodus met synthetische (neppe) testbestanden en analyseer het percentage false positives.
- Verifieer of gebruikers een begrijpelijke melding (policy tip) krijgen met een veilige alternatieve werkwijze, zoals versleuteld delen.
- Controleer in het incidentoverzicht of geblokkeerde pogingen en gebruikersverklaringen (overrides) periodiek door beheer of de security officer worden beoordeeld.
- Controleer na elke wijziging of nieuwe deelkanalen (zoals cloudopslag, chat en USB-poorten) onder de beleidsscope vallen.
