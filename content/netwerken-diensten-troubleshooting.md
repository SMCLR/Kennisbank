---
id: smtp-handmatig-testen-openssl-s-client
title: SMTP handmatig testen met openssl s_client (STARTTLS en implicit TLS)
category: netwerken
subcategory: Protocollen handmatig testen
description: Een SMTP-server stap voor stap testen met openssl s_client: poort 25, 587 (STARTTLS) en 465 (implicit TLS), EHLO, certificaat en een testbericht, met uitleg van de antwoordcodes.
kind: procedure
platform: Platformonafhankelijk (Linux, macOS, Git Bash; Windows via OpenSSL)
version: OpenSSL 1.1.1 en 3.x; opties kunnen per versie verschillen
difficulty: gemiddeld
tech: [SMTP, TLS, OpenSSL]
tags: [smtp, smtp testen, openssl, s_client, starttls, submission, poort 25, poort 587, poort 465, ehlo, helo, mailserver testen, telnet alternatief, mail test, test smtp, smtps]
wp: [B1-K2-W1, B1-K2-W2]
related: [smtp-bounce-codes-4xx-5xx-lezen, mailrouting-dns-records-controleren-dig, mail-komt-niet-aan-diagnosepad, tls-certificaten-openssl, poorten-veelgebruikt, test-netconnection]
rights: Geen verhoogde rechten nodig; poort 25 uitgaand kan door provider of firewall geblokkeerd zijn
status: official
errorcodes: [220, 250, 354, 421, 450, 550, 554]
source: RFC 5321 Simple Mail Transfer Protocol | https://www.rfc-editor.org/rfc/rfc5321 | official | niet live gecontroleerd (2026-12)
source: OpenSSL documentatie s_client | https://docs.openssl.org/master/man1/openssl-s_client/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Met `openssl s_client` praat je zelf SMTP met een mailserver, ook over TLS. Je ziet de banner, de EHLO-opties (STARTTLS, AUTH, SIZE), het servercertificaat en de reactie op `MAIL FROM` en `RCPT TO`. Zo scheid je netwerk-, TLS- en mailproblemen. Telnet is hiervoor ongeschikt zodra TLS meespeelt, en staat op moderne systemen vaak niet meer geinstalleerd.

## Wanneer gebruik je dit?

- Een applicatie of printer kan geen mail versturen en je wilt weten of het aan netwerk, TLS, authenticatie of de ontvangende server ligt.
- Je wilt het certificaat van een mailserver controleren (naam, geldigheid, keten) zoals de client dat ziet.
- Je wilt zien welke opties de server adverteert voordat je een client configureert.

## Welke poort hoort bij welke modus?

| Poort | Gebruik | TLS-modus | s_client-optie |
|---|---|---|---|
| 25 | Server-naar-server (MX) | Opportunistisch STARTTLS | `-starttls smtp` |
| 587 | Submission voor gebruikers/apps | STARTTLS (meestal verplicht) | `-starttls smtp` |
| 465 | SMTP over TLS (implicit) | TLS vanaf de eerste byte | geen `-starttls` |

## Commando's

Eerst controleren of de poort open is (alleen lezen):

```powershell safe
Test-NetConnection -ComputerName mail.example.com -Port 587
```

Verbinden op submission met STARTTLS. `-crlf` zorgt dat Enter als CRLF wordt verstuurd, wat SMTP vereist. `-servername` zet de SNI-naam.

```bash safe
openssl s_client -connect mail.example.com:587 -starttls smtp -crlf -servername mail.example.com
```

Implicit TLS op poort 465:

```bash safe
openssl s_client -connect mail.example.com:465 -crlf -servername mail.example.com
```

Na de TLS-handshake typ je zelf de SMTP-dialoog. Dit levert een echt bericht af als de server het accepteert, dus gebruik een testadres.

```text change
EHLO werkstation.example.net
MAIL FROM:<test@example.net>
RCPT TO:<ontvanger@example.com>
DATA
Subject: SMTP-test
From: test@example.net
To: ontvanger@example.com

Dit is een handmatige test.
.
QUIT
```

## Verwachte uitvoer (voorbeeld)

```text output
220 mail.example.com ESMTP ready
250-mail.example.com
250-STARTTLS
250-SIZE 52428800
250 8BITMIME
250 2.1.0 Ok
250 2.1.5 Ok
354 End data with <CR><LF>.<CR><LF>
250 2.0.0 Ok: queued
221 2.0.0 Bye
```

Welke regels je precies ziet, verschilt per mailserver. Let op: in een echte sessie komt na de TLS-handshake veel certificaatinformatie voorbij voordat de `220`-banner of de `250`-regels verschijnen.

## Codes in de dialoog

- `220`: server is klaar. `250`: opdracht geaccepteerd. `354`: begin met de berichttekst, sluit af met een regel met alleen een punt.
- `421`: service tijdelijk niet beschikbaar. `4xx` is altijd tijdelijk, `5xx` permanent; zie het artikel over bounce-codes.
- `AUTH` in de EHLO-lijst betekent dat inloggen mogelijk is. Typ nooit echte wachtwoorden in een sessie die je daarna in een ticket plakt.

## Veelvoorkomende fouten

- **Time-out bij verbinden**: poort geblokkeerd door firewall of provider (poort 25 uitgaand vanaf thuis- en gastnetwerken is vaak dicht). Test dezelfde poort vanaf een ander netwerk.
- **`verify error:num=20` of `num=21`**: de certificaatketen is niet te valideren; controleer intermediate-certificaten en de vertrouwde CA-bundel.
- **Certificaatnaam komt niet overeen**: je verbindt op een naam die niet in het certificaat staat. Gebruik de naam die de client ook gebruikt.
- **Direct `554` of verbreking**: de server weigert je IP-adres (blacklist, geen reverse DNS of geen relay-recht).
- **Commando's lijken te hangen**: `-crlf` vergeten.

## Controle achteraf

- Controleer of het testbericht aankomt en bekijk de mailheaders (`Received`-regels) voor het pad.
- Noteer banner, EHLO-opties en certificaatgegevens in het ticket, zonder wachtwoorden.

> [!WAARSCHUWING] Een handmatige sessie met `DATA` verstuurt echte mail. Gebruik alleen eigen testadressen en nooit een externe server om mee te testen zonder toestemming.

> [!LET OP] Een open relay testen op andermans server kan als misbruik worden gezien. Test alleen servers waarvoor je beheerder bent.

---
id: imap-pop3-handmatig-testen-openssl
title: IMAP en POP3 handmatig testen met openssl s_client
category: netwerken
subcategory: Protocollen handmatig testen
description: Een IMAP- of POP3-server testen met openssl s_client op poort 993/995 of met STARTTLS op 143/110, met de minimale commando's CAPABILITY, LIST en SELECT, en wat de antwoorden betekenen.
kind: procedure
platform: Platformonafhankelijk (Linux, macOS, Git Bash; Windows via OpenSSL)
version: OpenSSL 1.1.1 en 3.x
difficulty: gemiddeld
tech: [IMAP, POP3, TLS, OpenSSL]
tags: [imap, pop3, imaps, pop3s, poort 993, poort 995, poort 143, poort 110, mailbox, capability, starttls, openssl, s_client, mailclient verbindt niet, inloggen testen, mail ophalen]
wp: [B1-K2-W1, B1-K2-W2]
related: [smtp-handmatig-testen-openssl-s-client, tls-certificaten-openssl, poorten-veelgebruikt, email-outlook-problemen-diagnosepad, test-netconnection]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: []
source: RFC 9051 IMAP4rev2 | https://www.rfc-editor.org/rfc/rfc9051 | official | niet live gecontroleerd (2026-12)
source: RFC 1939 Post Office Protocol Version 3 | https://www.rfc-editor.org/rfc/rfc1939 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een mailclient meldt vaak alleen "kan geen verbinding maken". Met `openssl s_client` kijk je zelf of de poort bereikbaar is, of TLS slaagt, welke authenticatiemethoden de server aanbiedt en of inloggen werkt. Zo vind je de laag waar het misgaat.

## Poorten

| Protocol | Poort | TLS |
|---|---|---|
| IMAP | 143 | STARTTLS (`-starttls imap`) |
| IMAP | 993 | Implicit TLS |
| POP3 | 110 | STARTTLS (`-starttls pop3`) |
| POP3 | 995 | Implicit TLS |

## Commando's

Poort en TLS controleren (alleen lezen, geen inlog):

```bash safe
openssl s_client -connect imap.example.com:993 -crlf -quiet -servername imap.example.com
```

STARTTLS-variant:

```bash safe
openssl s_client -connect imap.example.com:143 -starttls imap -crlf -quiet
```

Na de verbinding typ je IMAP-commando's. Elk commando begint met een eigen tag (`a1`, `a2`, ...). `a2 LOGIN` stuurt de inloggegevens leesbaar binnen de TLS-sessie; gebruik een testaccount.

```text safe
a1 CAPABILITY
a2 LOGIN testgebruiker <wachtwoord>
a3 LIST "" "*"
a4 SELECT INBOX
a5 LOGOUT
```

Voor POP3 op poort 995:

```bash safe
openssl s_client -connect pop.example.com:995 -crlf -quiet
```

```text safe
CAPA
USER testgebruiker
PASS <wachtwoord>
STAT
LIST
QUIT
```

## Verwachte uitvoer (voorbeeld)

```text output
* OK IMAP server ready
* CAPABILITY IMAP4rev1 AUTH=PLAIN AUTH=LOGIN
a1 OK CAPABILITY completed
a2 OK LOGIN completed
* 42 EXISTS
a4 OK [READ-WRITE] SELECT completed
```

De precieze tekst verschilt per serversoftware. Belangrijk zijn de statusworden: `OK`, `NO` (geweigerd) en `BAD` (syntaxfout) bij IMAP; `+OK` en `-ERR` bij POP3.

## Veelvoorkomende fouten

- `a2 NO` na `LOGIN`: onjuiste gegevens, account geblokkeerd of de server vereist een andere methode (bijvoorbeeld OAuth, of een app-wachtwoord).
- Server adverteert `LOGINDISABLED` in `CAPABILITY`: eerst STARTTLS afdwingen; inloggen zonder TLS is uitgezet.
- Verbinding wordt direct verbroken: IP geblokkeerd, of te veel mislukte pogingen (fail2ban-achtige blokkade).
- Certificaatfout in `s_client`: client zal dezelfde fout geven; zie het artikel over certificaatfouten.
- Moderne clouddiensten sluiten basisinlog (gebruikersnaam en wachtwoord) uit; dan lukt `LOGIN` nooit, ook niet met juiste gegevens.

## Controle achteraf

Open de mailclient opnieuw met dezelfde serverinstellingen (naam, poort, beveiliging) die in de test werkten en controleer of het account synchroniseert.

> [!LET OP] Een POP3-sessie met `RETR` en `DELE` kan berichten van de server verwijderen. Gebruik in een test alleen `STAT`, `LIST` en `QUIT`.

> [!WAARSCHUWING] Typ echte wachtwoorden niet in een terminal waarvan de scrollback of shellhistorie wordt bewaard of gedeeld.

---
id: http-handmatig-testen-curl-nc-openssl
title: HTTP handmatig testen met curl, nc en openssl s_client
category: netwerken
subcategory: Protocollen handmatig testen
description: Een webserver op verschillende niveaus testen: ruwe HTTP/1.1-aanvraag met nc, HTTPS met openssl s_client, en curl met --resolve en Host-header om een specifieke server of virtual host te bevragen.
kind: procedure
platform: Platformonafhankelijk (curl.exe op Windows 10/11)
version: curl 7.x/8.x
difficulty: gemiddeld
tech: [HTTP, HTTPS, curl, OpenSSL]
tags: [http, https, curl, nc, netcat, openssl, host header, virtual host, resolve, head request, http test, webserver testen, loadbalancer backend testen, http 1.1, sni]
wp: [B1-K2-W1, B1-K2-W2]
related: [http-statuscodes-rest, linux-curl-wget-netwerk-cli, curl-timing-write-out-diagnose, linux-curl-http-redirect-chain, http-headers-cookies-inspecteren-curl, tls-certificaten-openssl]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [200, 301, 400, 404]
source: RFC 9112 HTTP/1.1 | https://www.rfc-editor.org/rfc/rfc9112 | official | niet live gecontroleerd (2026-12)
source: curl manpage | https://curl.se/docs/manpage.html | official | niet live gecontroleerd (2026-12)
---

## Doel

HTTP is tekst. Door een aanvraag zelf te sturen zie je precies wat de server terugstuurt en sluit je clientfouten (browsercache, extensies, proxy-instellingen) uit. Dit is ook de snelste manier om één bepaalde backend achter een load balancer te testen.

## Wanneer gebruik je dit?

- Een site werkt in de browser niet, en je wilt zien of de server zelf goed antwoordt.
- Je wilt een nieuwe server testen voordat DNS ernaar verwijst.
- Je wilt de `Host`-header of SNI bewust anders zetten (virtual hosts).

## Commando's

Ruwe aanvraag over platte HTTP met netcat. `Connection: close` zorgt dat de server na het antwoord sluit.

```bash safe
printf 'HEAD / HTTP/1.1\r\nHost: www.example.com\r\nConnection: close\r\n\r\n' | nc www.example.com 80
```

Dezelfde aanvraag over TLS:

```bash safe
printf 'HEAD / HTTP/1.1\r\nHost: www.example.com\r\nConnection: close\r\n\r\n' | openssl s_client -quiet -connect www.example.com:443 -servername www.example.com
```

Met curl alleen de headers opvragen (HEAD):

```bash safe
curl -sS -I https://www.example.com/
```

Een bepaalde server testen zonder DNS aan te passen. `--resolve` laat curl voor de naam een eigen IP gebruiken en behoudt SNI en `Host`:

```bash safe
curl -sS -I --resolve www.example.com:443:192.0.2.10 https://www.example.com/
```

Alleen de statuscode en de tijd tonen:

```bash safe
curl -sS -o /dev/null -w '%{http_code} %{time_total}s\n' https://www.example.com/
```

Op Windows 10/11 heet het programma `curl.exe`, omdat `curl` in Windows PowerShell 5.1 een alias van `Invoke-WebRequest` is:

```powershell safe
curl.exe -sS -I https://www.example.com/
```

## Verwachte uitvoer (voorbeeld)

```text output
HTTP/1.1 200 OK
Content-Type: text/html; charset=UTF-8
Content-Length: 1256
Connection: close
```

## Waarom `--resolve` en niet het hosts-bestand?

`--resolve` geldt alleen voor die ene opdracht en vergeet je niet terug te zetten. Met `-H 'Host: ...'` op een IP-URL verandert wel de header maar niet de SNI, waardoor TLS het verkeerde certificaat kan geven; `--resolve` is dan betrouwbaarder.

## Veelvoorkomende fouten

- `400 Bad Request` bij nc: `Host`-header vergeten of regeleinden niet CRLF.
- `curl: (60) SSL certificate problem`: certificaatketen of naam klopt niet voor de naam die je gebruikt.
- `curl: (7) Failed to connect`: poort dicht of server niet bereikbaar; zie ook de netwerkdiagnose.
- Redirect niet gevolgd: curl volgt standaard geen `301/302`; gebruik `-L` om te volgen.

## Controle achteraf

Vergelijk het resultaat via de bedoelde naam en via het directe IP. Verschillen wijzen op load balancer, proxy of virtual-hostconfiguratie.

> [!TIP] Gebruik `-k` (certificaatcontrole uitzetten) alleen tijdelijk om te zien of de fout in het certificaat zit en nooit als vaste oplossing.

---
id: ldap-ldapsearch-bind-testen
title: LDAP testen met ldapsearch: bind, zoekopdracht en TLS
category: netwerken
subcategory: Protocollen handmatig testen
description: LDAP- en Active Directory-bereikbaarheid testen met ldapsearch en PowerShell: rootDSE lezen, binden, zoeken, ldap versus ldaps, en veelvoorkomende bind-fouten.
kind: procedure
platform: Linux/macOS (OpenLDAP-clienttools); Windows (PowerShell, Test-NetConnection)
version: OpenLDAP 2.x; Windows PowerShell 5.1 of PowerShell 7
difficulty: gevorderd
tech: [LDAP, LDAPS, Active Directory, OpenLDAP]
tags: [ldap, ldaps, ldapsearch, bind, rootdse, active directory, poort 389, poort 636, poort 3268, global catalog, starttls, directory test, ldap bind, invalid credentials, sAMAccountName, adsisearcher]
wp: [B1-K2-W1, B1-K2-W2]
related: [ad-ldap-kerberos-poorten-firewall, dns-srv-records-dc-locator, kerberos-ntlm-authenticatie-klist, test-netconnection, ldp-adsi-edit-concept, poorten-veelgebruikt]
rights: Leesrechten in de directory; anoniem lezen van rootDSE is meestal toegestaan
status: official
errorcodes: ["ldap_bind: Invalid credentials (49)", "Can't contact LDAP server (-1)", "Strong(er) authentication required (8)"]
source: RFC 4511 LDAP protocol | https://www.rfc-editor.org/rfc/rfc4511 | official | niet live gecontroleerd (2026-12)
source: OpenLDAP ldapsearch(1) | https://www.openldap.org/software/man.cgi?query=ldapsearch | official | niet live gecontroleerd (2026-12)
---

## Doel

Applicaties, VPN-appliances en Linux-hosts gebruiken LDAP om gebruikers te zoeken en te authenticeren. Met `ldapsearch` test je dezelfde stappen handmatig: bereikbaarheid, TLS, bind (inloggen) en zoekopdracht. Zo zie je of een fout in netwerk, certificaat, account of zoekfilter zit.

## Poorten

| Poort | Gebruik |
|---|---|
| 389 | LDAP (plus StartTLS) |
| 636 | LDAPS (TLS vanaf het begin) |
| 3268 | Global Catalog (LDAP) |
| 3269 | Global Catalog (LDAPS) |

## Commando's

Poortbereikbaarheid vanaf Windows:

```powershell safe
Test-NetConnection -ComputerName dc01.example.local -Port 389
Test-NetConnection -ComputerName dc01.example.local -Port 636
```

rootDSE lezen (anoniem). Dit toont `namingContexts`, ondersteunde mechanismen en de naam van de server, zonder account:

```bash safe
ldapsearch -x -H ldap://dc01.example.local -b "" -s base -LLL namingContexts defaultNamingContext
```

Binden met een serviceaccount en één gebruiker opzoeken. `-W` vraagt het wachtwoord interactief zodat het niet in de shellhistorie komt:

```bash safe
ldapsearch -x -H ldaps://dc01.example.local:636 -D "svc-ldap@example.local" -W -b "dc=example,dc=local" -LLL "(sAMAccountName=jdoe)" cn mail memberOf
```

Zelfde via StartTLS op poort 389 (`-ZZ` eist dat StartTLS slaagt):

```bash safe
ldapsearch -x -ZZ -H ldap://dc01.example.local -D "svc-ldap@example.local" -W -b "dc=example,dc=local" -LLL "(sAMAccountName=jdoe)" cn
```

Zonder extra tools in Windows PowerShell, met de huidige aangemelde gebruiker:

```powershell safe
([adsisearcher]"(sAMAccountName=jdoe)").FindOne().Properties
```

## Verwachte uitvoer (voorbeeld)

```text output
dn: CN=Jan Jansen,OU=Gebruikers,DC=example,DC=local
cn: Jan Jansen
mail: jdoe@example.com
```

## Veelvoorkomende fouten

| Melding | Betekenis en aanpak |
|---|---|
| `Can't contact LDAP server (-1)` | Netwerk, DNS of poort: test de naam en poort eerst. Bij LDAPS ook certificaat. |
| `Invalid credentials (49)` | Onjuist wachtwoord of accountnaam. Bij Active Directory staat in de melding een `data`-subcode; `52e` betekent ongeldige gegevens. |
| `Strong(er) authentication required (8)` | De server weigert een onbeveiligde simpele bind; gebruik LDAPS of StartTLS. |
| `Size limit exceeded` | Zoekopdracht geeft te veel resultaten; versmal het filter of de base. |
| TLS-fout bij `ldaps://` | Certificaat van de domeincontroller wordt niet vertrouwd of heeft een andere naam dan je gebruikt. |

> [!VERIFIEER] De exacte betekenis van AD-subcodes (`data 52e`, `525`, `532`, `775`) controleren in de Microsoft-documentatie voor jouw Windows Server-versie voordat je er beleid op baseert.

## Controle achteraf

Gebruik in de applicatie dezelfde server, poort, base-DN en filter als in de werkende `ldapsearch`. Verschilt de applicatie, vergelijk dan het gebruikte filter (bijvoorbeeld `userPrincipalName` versus `sAMAccountName`).

> [!LET OP] Bind-gegevens van een serviceaccount horen niet in tickets of scripts in leesbare tekst. Gebruik een kluis of een interactieve prompt.

> [!WAARSCHUWING] Leg een serviceaccount met leesrechten in de directory vast en gebruik geen beheerdersaccount voor LDAP-koppelingen.

---
id: ad-ldap-kerberos-poorten-firewall
title: Active Directory-poorten door firewalls: Kerberos, LDAP, SMB en RPC testen
category: netwerken
subcategory: Netwerkdiensten en firewalls
description: Overzicht van de poorten die een Windows-client of -server nodig heeft naar een domeincontroller, hoe je ze systematisch test vanuit een VLAN en welke symptomen een ontbrekende poort geeft.
kind: reference
platform: Windows Server (AD DS); Windows 10/11 clients
version: Gebaseerd op algemeen bekende AD-poortvereisten; controleer voor jouw versie
difficulty: gevorderd
tech: [Active Directory, Kerberos, LDAP, SMB, RPC, DNS, Firewall]
tags: [active directory, domeincontroller, poorten, firewall, kerberos, poort 88, ldap 389, smb 445, rpc 135, dynamische rpc, 49152, 3268, global catalog, 464, kpasswd, segmentatie, dc poorten, domein join mislukt, gpo ophalen]
wp: [B1-K2-W1, B1-K2-W2]
related: [ldap-ldapsearch-bind-testen, dns-srv-records-dc-locator, kerberos-ntlm-authenticatie-klist, test-netconnection, poorten-veelgebruikt, firewall-troubleshooting-methode-log-test-regelvolgorde, segmentatietest-vlan-naar-vlan-matrix]
rights: Test-NetConnection vraagt geen verhoogde rechten
status: official
errorcodes: []
source: Microsoft Learn - Service overview and network port requirements for Windows | https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/service-overview-and-network-port-requirements | official | niet live gecontroleerd (2026-12)
---

## Doel

Een domeinlid moet vanuit zijn VLAN meerdere poorten naar een domeincontroller (DC) bereiken. Staat er één dicht, dan lijkt "het domein" kapot: aanmelden duurt lang, groepsbeleid komt niet binnen, domein-join mislukt. Dit artikel geeft de poortlijst en een testmethode.

## Poorten van client naar domeincontroller

| Dienst | Poort | Protocol | Gebruik |
|---|---|---|---|
| DNS | 53 | TCP en UDP | SRV-records vinden, naamresolutie |
| Kerberos | 88 | TCP en UDP | Tickets aanvragen |
| RPC endpoint mapper | 135 | TCP | Dienstopzoeking voor RPC |
| NTP | 123 | UDP | Tijdsynchronisatie (via w32time) |
| LDAP | 389 | TCP en UDP | Directory-opvraging, DC-locator |
| SMB | 445 | TCP | SYSVOL en NETLOGON (groepsbeleid, logonscripts) |
| Kerberos wachtwoord wijzigen | 464 | TCP en UDP | kpasswd |
| LDAPS | 636 | TCP | LDAP over TLS |
| Global Catalog | 3268 en 3269 | TCP | Forest-brede zoekopdrachten |
| RPC dynamisch | 49152-65535 | TCP | Standaard bereik voor RPC-diensten op moderne Windows |

Voor domein-join, replicatie en beheer komen er meer onderdelen bij (bijvoorbeeld AD Web Services op 9389).

## Wanneer gebruik je dit?

- Een nieuw VLAN, DMZ of vestiging krijgt domeinlid-systemen.
- Domein-join, aanmelden of groepsbeleid werkt niet in één netwerk, maar wel in een ander.
- Na een firewallwijziging in de regelset tussen client- en servernetwerk.

## Commando's

Test vanaf een client in het te testen VLAN. Dit probeert alleen een TCP-verbinding en wijzigt niets.

```powershell safe
$dc = 'dc01.example.local'
foreach ($p in 53,88,135,389,445,464,636,3268) {
  $r = Test-NetConnection -ComputerName $dc -Port $p -WarningAction SilentlyContinue
  '{0,-5} {1}' -f $p, $(if ($r.TcpTestSucceeded) {'open'} else {'DICHT of gefilterd'})
}
```

De DC vinden die de client zou gebruiken en de SRV-records controleren:

```cmd safe
nltest /dsgetdc:example.local
nslookup -type=SRV _ldap._tcp.dc._msdcs.example.local
```

## Verwachte uitvoer (voorbeeld)

```text output
53    open
88    open
135   open
389   open
445   open
464   open
636   open
3268  open
```

## Beperkingen van deze test

- `Test-NetConnection` toetst alleen TCP. UDP-poorten (Kerberos 88, NTP 123, DNS 53) kun je zo niet testen; Kerberos valt bij grote tickets of UDP-problemen terug op TCP.
- Een open poort 135 bewijst niet dat het dynamische RPC-bereik 49152-65535 open is. Een client die wel 135 bereikt maar daarna blijft hangen, wijst vaak op dat bereik.
- Een firewall met "drop" geeft een time-out; een firewall met "reject" geeft direct een weigering. Dat verschil helpt de bron te lokaliseren.

## Symptomen per ontbrekende poort

- **53 dicht**: domeinnaam is niet te vinden, alles faalt direct.
- **88 dicht**: aanmelden valt terug op NTLM of faalt; tijdsverschil-fouten kunnen ook meespelen.
- **445 dicht**: aanmelden duurt lang en GPO's en logonscripts ontbreken (SYSVOL-toegang).
- **389 dicht**: DC-locator en LDAP-bevragingen falen.
- **Dynamisch RPC dicht**: gpupdate, domein-join en MMC-beheer hangen of geven "RPC-server is niet beschikbaar".

## Controle achteraf

Voer `gpupdate /force` uit op een testclient, meld opnieuw aan en controleer met `klist` of Kerberos-tickets worden uitgegeven.

> [!LET OP] Open het dynamische RPC-bereik niet tegen "any". Beperk bron en bestemming tot de client-VLAN's en DC's en leg de uitzondering vast.

> [!INFO] Deze lijst is een basis. Controleer voor jouw omgeving de officiele Microsoft-documentatie, vooral bij trusts, replicatie en ADCS.

---
id: smtp-bounce-codes-4xx-5xx-lezen
title: SMTP-bouncemeldingen lezen (4xx tijdelijk, 5xx permanent en x.y.z-codes)
category: netwerken
subcategory: Mail troubleshooting
description: Een bounce of NDR ontleden: het verschil tussen 4xx en 5xx, de betekenis van uitgebreide statuscodes zoals 5.1.1 en 5.7.1 en welke vervolgstap bij welke melding hoort.
kind: reference
platform: Platformonafhankelijk
version: RFC 5321 en RFC 3463; teksten verschillen per mailserver
difficulty: gemiddeld
tech: [SMTP, E-mail]
tags: [bounce, ndr, non-delivery report, onbestelbaar, undeliverable, smtp foutcodes, 550, 554, 450, 421, 5.1.1, 5.7.1, 5.2.2, mailbox vol, relay denied, user unknown, greylisting, bouncemelding, enhanced status code]
wp: [B1-K2-W1, B1-K2-W2]
related: [smtp-handmatig-testen-openssl-s-client, mailrouting-dns-records-controleren-dig, mail-komt-niet-aan-diagnosepad, emailbeveiliging-spf-dkim-dmarc]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [421, 450, 451, 452, 550, 551, 552, 553, 554, 5.1.1, 5.1.2, 5.2.2, 5.4.4, 5.7.1]
source: RFC 5321 Simple Mail Transfer Protocol | https://www.rfc-editor.org/rfc/rfc5321 | official | niet live gecontroleerd (2026-12)
source: RFC 3463 Enhanced Mail System Status Codes | https://www.rfc-editor.org/rfc/rfc3463 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een bouncebericht (NDR, non-delivery report) bevat meestal precies de reden waarom een bericht niet is afgeleverd. Dit artikel helpt de melding te ontleden: eerst de klasse (tijdelijk of permanent), dan de uitgebreide code, dan de vrije tekst van de ontvangende server.

## Wanneer gebruik je dit?

- Een gebruiker krijgt een "Undeliverable" of "Delivery Status Notification (Failure)" terug.
- Je ziet in een maillog een regel met een code als `550 5.1.1` en moet bepalen wie het probleem moet oplossen: afzender, ontvanger of beheerder.
- Je beoordeelt of een bericht nog opnieuw wordt geprobeerd (4xx) of definitief is mislukt (5xx).

## Opbouw van een melding

Een SMTP-antwoord begint met een driecijferige code. Het eerste cijfer is de klasse. Daarna volgt vaak een uitgebreide code in de vorm `klasse.onderwerp.detail` (RFC 3463) en een vrije tekst.

```text output
550 5.1.1 <jan@voorbeeld.nl>: Recipient address rejected: User unknown in virtual mailbox table
```

| Deel | Betekenis |
| --- | --- |
| `2xx` | Gelukt (bijvoorbeeld `250 OK`) |
| `3xx` | Server wacht op meer invoer (`354` na `DATA`) |
| `4xx` | Tijdelijke fout: de verzendende server probeert het later opnieuw |
| `5xx` | Permanente fout: de verzendende server geeft op en stuurt een bounce |
| `x.1.x` | Probleem met het adres |
| `x.2.x` | Probleem met de mailbox |
| `x.3.x` | Probleem met het mailsysteem |
| `x.4.x` | Probleem met netwerk of routering |
| `x.7.x` | Beveiliging of beleid |

## Veelvoorkomende codes

| Code | Gangbare betekenis | Eerste actie |
| --- | --- | --- |
| `421` | Service niet beschikbaar, verbinding wordt gesloten (overbelast of throttling) | Later opnieuw; bij blijvend probleem de ontvangende partij benaderen |
| `450` / `451` / `452` | Tijdelijk geweigerd of lokale fout; `452` is vaak te weinig opslag of te veel ontvangers | Wachten; berichten blijven in de wachtrij van de afzender |
| `550 5.1.1` | Ontvangeradres bestaat niet | Adres controleren op typefouten; verouderde autocomplete-regel in Outlook verwijderen |
| `550 5.1.2` | Domein van de ontvanger bestaat niet of is niet bereikbaar in DNS | MX en domeinnaam controleren |
| `552 5.2.2` | Mailbox van de ontvanger is vol | Ontvanger moet ruimte maken |
| `553` | Adres niet toegestaan (syntaxis) | Adres controleren |
| `554` | Transactie mislukt; vaak een beleidsweigering | De tekst erachter lezen |
| `5.4.4` | Kan niet routeren (geen route naar de bestemming) | MX-records en connectors controleren |
| `5.7.1` | Niet toegestaan: relay geweigerd, geblokkeerd of authenticatie vereist | Zie tekst: relay, blokkade of SPF/DMARC |

> [!INFO] Mailservers van verschillende leveranciers gebruiken dezelfde klassen, maar eigen tekst en soms eigen detailcodes. Behandel de vrije tekst als leidend en zoek die letterlijk op in de documentatie van de ontvangende partij.

## Procedure

1. Zoek in de bounce de regel met `Diagnostic-Code`, `Remote Server returned` of de code met `5.`. Kopieer die letterlijk.
2. Bepaal de klasse: 4xx betekent wachten en de wachtrij volgen, 5xx betekent dat het bericht niet meer wordt herhaald.
3. Bepaal wie de melding afgaf. Staat de naam van de eigen server in de bounce, dan is het probleem lokaal (bijvoorbeeld een connector). Staat er de naam van de ontvangende server, dan weigerde die partij het bericht.
4. Volg de vervolgstap uit de tabel hierboven. Lees bij `5.7.1` de vrije tekst: gaat het over relay, over een blokkadelijst of over SPF/DKIM/DMARC?
5. Test zo nodig de verbinding zelf, zie [SMTP handmatig testen](smtp-handmatig-testen-openssl-s-client).

Een bounce in een Postfix-log herken je aan `status=bounced` of `status=deferred`:

```bash safe
grep -E "status=(bounced|deferred)" /var/log/mail.log | tail -n 20
```

## Veelvoorkomende fouten

- **Een 4xx behandelen als definitieve fout.** Een server gebruikt `450` of `451` ook voor greylisting; de herpoging slaagt vaak na enkele minuten.
- **Het mislukte adres als fout zien terwijl de afzender de fout is.** Bij `5.1.1` is vrijwel altijd het adres onjuist of de mailbox verwijderd.
- **De bounce van een ander systeem lezen.** Bij doorgestuurde of gerelayde mail kan de bounce komen van een tussenliggende server. Kijk naar de `Reporting-MTA` of `Received`-regels.
- **Alleen de gebruikersvriendelijke tekst lezen** en niet de technische sectie onderaan het bericht.

## Controle achteraf

- Stuur na de oplossing een nieuw testbericht en bevestig dat er geen bounce terugkomt.
- Controleer in het maillog van de eigen server of de laatste poging `status=sent` of `250` geeft.

## Waarschuwingen

> [!TIP] Bewaar bij een lastige bounce de volledige tekst als bijlage in het ticket. De exacte tekst van de ontvangende server is vaak nodig om bij een externe partij een blokkade te laten opheffen.

> [!VERIFIEER] De details van 5.4.4 en 5.7.1 verschillen per leverancier. Controleer de betekenis in de documentatie van de betreffende mailserver of dienst.

---
id: mailrouting-dns-records-controleren-dig
title: Mailrouting controleren met dig: MX, SPF, DKIM, DMARC en PTR
category: netwerken
subcategory: Mailrouting
description: De DNS-records die mailaflevering bepalen opvragen en beoordelen met dig en Resolve-DnsName: MX-prioriteit, SPF-opbouw, DKIM-selector, DMARC-beleid en reverse DNS van de verzendende server.
kind: procedure
platform: Platformonafhankelijk (dig) en Windows (Resolve-DnsName)
version: dig uit BIND 9; Windows PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [DNS, SMTP, dig, PowerShell]
tags: [mx record, spf, dkim, dmarc, ptr, reverse dns, mailrouting, mailserver dns, txt record, dig mx, resolve-dnsname, nslookup type mx, mail komt niet aan, spf lookup limiet, selector, _domainkey, _dmarc]
wp: [B1-K2-W1, B1-K2-W2]
related: [smtp-bounce-codes-4xx-5xx-lezen, mail-komt-niet-aan-diagnosepad, emailbeveiliging-spf-dkim-dmarc, dns-recordtypen-uitleg, dns-reverse-lookup-ptr-arpa, nslookup-dig, smtp-handmatig-testen-openssl-s-client]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: []
source: RFC 5321 sectie 5 (mailroutering via MX) | https://www.rfc-editor.org/rfc/rfc5321 | official | niet live gecontroleerd (2026-12)
source: RFC 7208 Sender Policy Framework | https://www.rfc-editor.org/rfc/rfc7208 | official | niet live gecontroleerd (2026-12)
source: RFC 7489 DMARC | https://www.rfc-editor.org/rfc/rfc7489 | official | niet live gecontroleerd (2026-12)
---

## Doel

Of mail aankomt, hangt voor een groot deel af van DNS: waar moet mail voor een domein heen (MX), wie mag namens het domein verzenden (SPF, DKIM), wat moet er met mislukte controles gebeuren (DMARC) en komt het IP-adres van de verzender overeen met een naam (PTR). Dit artikel toont hoe je die records opvraagt en beoordeelt. Voor de achtergrond zie [e-mailbeveiliging SPF, DKIM en DMARC](emailbeveiliging-spf-dkim-dmarc).

## Wanneer gebruik je dit?

- Mail naar of van een domein komt niet aan en je wilt de DNS-kant uitsluiten.
- Je hebt een nieuwe mailprovider ingesteld en wilt de records controleren.
- Een ontvanger meldt dat mail als spam of `5.7.1` wordt afgewezen.

## Commando's

Alle onderstaande opdrachten vragen alleen gegevens op. Vervang `voorbeeld.nl` door het eigen domein.

MX-records (waar moet mail voor het domein heen):

```bash safe
dig MX voorbeeld.nl +short
```

SPF staat als TXT-record op de domeinnaam zelf; zoek het record dat met `v=spf1` begint:

```bash safe
dig TXT voorbeeld.nl +short
```

DKIM staat onder `<selector>._domainkey.<domein>`. De selector vind je in de header `DKIM-Signature` (veld `s=`) van een verzonden bericht:

```bash safe
dig TXT selector1._domainkey.voorbeeld.nl +short
```

DMARC staat op `_dmarc.<domein>`:

```bash safe
dig TXT _dmarc.voorbeeld.nl +short
```

PTR van het IP-adres van de uitgaande mailserver:

```bash safe
dig -x 192.0.2.25 +short
```

Windows (zonder dig):

```powershell safe
Resolve-DnsName -Name voorbeeld.nl -Type MX
Resolve-DnsName -Name _dmarc.voorbeeld.nl -Type TXT
Resolve-DnsName -Name 25.2.0.192.in-addr.arpa -Type PTR
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `+short` | Toont alleen het antwoord, geen header of statistiek |
| `-x <ip>` | Reverse lookup: bouwt zelf de `in-addr.arpa`-naam |
| `@<server>` | Vraagt een specifieke DNS-server, bijvoorbeeld de eigen resolver of een publieke, om verschillen te zien |
| `MX`, `TXT` | Recordtype dat wordt opgevraagd |

## Voorbeeld en verwachte uitvoer

```text output
10 mx1.voorbeeld.nl.
20 mx2.voorbeeld.nl.
```

Een lagere prioriteit (hier 10) wordt eerst geprobeerd. Een SPF-record ziet er bijvoorbeeld zo uit:

```text output
"v=spf1 ip4:192.0.2.25 include:spf.mailprovider.example -all"
```

| SPF-onderdeel | Betekenis |
| --- | --- |
| `ip4:` / `ip6:` | Toegestane verzendadressen |
| `include:` | Neemt het SPF-beleid van een andere domeinnaam over |
| `-all` | Alles wat niet genoemd is, mislukt (hard fail) |
| `~all` | Soft fail: niet genoemd, maar niet hard afwijzen |

Een DMARC-record:

```text output
"v=DMARC1; p=quarantine; rua=mailto:dmarc@voorbeeld.nl"
```

`p=` is het beleid (`none`, `quarantine` of `reject`), `rua=` het adres voor samengevatte rapporten.

## Beoordelen

1. **MX:** bestaat er minstens een record, wijst elk record naar een hostnaam (niet naar een IP-adres) en die hostnaam naar een A- of AAAA-record? Een MX hoort niet naar een CNAME te wijzen.
2. **SPF:** staat er precies een `v=spf1`-record per domein? Twee SPF-records geven een permanente SPF-fout. Het aantal DNS-opzoekingen (`include`, `a`, `mx`, `ptr`, `exists`, `redirect`) is volgens RFC 7208 beperkt tot 10.
3. **DKIM:** levert de selector een TXT met `v=DKIM1` en `p=`? Een leeg of ontbrekend antwoord betekent dat de gepubliceerde sleutel niet gevonden wordt.
4. **DMARC:** staat het record op `_dmarc` en begint het met `v=DMARC1`?
5. **PTR:** komt de PTR-naam van het verzendende IP overeen met een naam die weer naar dat IP wijst (forward-confirmed reverse DNS)? Veel ontvangers beoordelen dit.

## Veelvoorkomende fouten

- **Geen antwoord terwijl het record bestaat.** Je bevraagt een resolver die het oude antwoord nog in de cache heeft. Vraag de gezaghebbende server met `@<ns>` of wacht op de TTL.
- **Lange SPF- of DKIM-waarde in meerdere stukken.** TXT-strings zijn per stuk maximaal 255 tekens; meerdere aaneengesloten stukken in een record zijn normaal. Twee losse `v=spf1`-records zijn wel fout.
- **DKIM-selector verkeerd.** Controleer in de berichtheader welke selector werkelijk gebruikt wordt.
- **MX wijst naar een IP-adres of een alias.** Vervang door een hostnaam met A/AAAA-record.

## Controle achteraf

Stuur een testbericht naar een extern adres en lees in de ontvangen header de resultaten `spf=`, `dkim=` en `dmarc=` onder `Authentication-Results`. Zie ook [phishing-mailheaders analyseren](phishing-mailheaders-analyseren) voor het lezen van headers.

## Waarschuwingen

> [!LET OP] Wijzig SPF of DMARC nooit direct naar `-all` of `p=reject` zonder eerst te controleren welke systemen (webformulieren, nieuwsbrieftools, printers) namens het domein mailen. Anders worden legitieme berichten geweigerd.

---
id: mail-komt-niet-aan-diagnosepad
title: Diagnosepad: mail komt niet aan (beslismomenten van afzender tot postbus)
category: netwerken
subcategory: Mail troubleshooting
description: Vaste volgorde om te vinden waar een e-mail blijft hangen: bounce lezen, DNS en verbinding testen, wachtrij en message trace controleren en ontvangerskant uitsluiten.
kind: troubleshooting
platform: Platformonafhankelijk
version: Algemeen; voorbeelden voor Postfix en Exchange Online
difficulty: gemiddeld
tech: [SMTP, DNS, E-mail]
tags: [mail komt niet aan, e-mail niet ontvangen, mail blijft hangen, wachtrij, queue, message trace, spam, quarantaine, mailflow, diagnosepad, geen mail, mail vertraagd, mail kwijt, delivery]
wp: [B1-K2-W1, B1-K2-W2]
related: [smtp-bounce-codes-4xx-5xx-lezen, mailrouting-dns-records-controleren-dig, smtp-handmatig-testen-openssl-s-client, exo-message-trace-mailflow, m365-email-quarantaine-diagnose, email-outlook-problemen-diagnosepad, poorten-veelgebruikt]
rights: Voor wachtrij en message trace is beheerdersrecht op de mailserver of tenant nodig
status: practice
errorcodes: []
source: RFC 5321 Simple Mail Transfer Protocol | https://www.rfc-editor.org/rfc/rfc5321 | official | niet live gecontroleerd (2026-12)
---

## Doel

Bij "mail komt niet aan" kan de oorzaak bij de afzender, in DNS, onderweg, bij de ontvangende server of in de postbus zelf liggen. Dit pad zoekt de plek aan de hand van bewijs, niet op gevoel.

## Wanneer gebruik je dit?

Een gebruiker meldt dat een bericht niet of te laat is aangekomen, en je weet nog niet of het een afzender-, DNS-, route- of ontvangerprobleem is.

## Intake

Verzamel eerst: afzenderadres, ontvangeradres, tijdstip (met tijdzone), onderwerp, of er een bounce kwam en de volledige tekst daarvan. Zonder tijdstip en adressen is zoeken in logs onbegonnen.

## Beslispad

1. **Is er een bounce?** Ja: lees de code met [bouncemeldingen lezen](smtp-bounce-codes-4xx-5xx-lezen). Een `5.1.1` is een adresfout, een `5.7.1` een beleidsweigering. Nee: ga naar stap 2.
2. **Heeft de afzenderkant het bericht verlaten?** Controleer de map Verzonden en de uitgaande wachtrij. Op Postfix:

```bash safe
postqueue -p
```

3. **Staat het bericht vast in de wachtrij?** De uitvoer toont per bericht de reden van uitstel. Veelvoorkomend: verbinding time-out (poort 25 geblokkeerd of server onbereikbaar) of DNS-fout. Ga dan naar stap 4. Staat er niets in de wachtrij, ga naar stap 6.
4. **Klopt DNS voor het ontvangende domein?** Controleer MX en de bereikbaarheid van de hostnaam, zie [mailrouting-records controleren](mailrouting-dns-records-controleren-dig).

```bash safe
dig MX voorbeeld.nl +short
```

5. **Is de poort bereikbaar vanaf de verzendende server?** Test poort 25 naar de MX-host (zie [SMTP handmatig testen](smtp-handmatig-testen-openssl-s-client)):

```bash safe
nc -vz -w 5 mx1.voorbeeld.nl 25
```

Een time-out wijst vaak op een firewall of een provider die uitgaand poort 25 blokkeert. "Connection refused" betekent dat de ontvangende server op dat adres niet luistert.

6. **Is het bericht door onze kant verstuurd?** Controleer de message trace of het maillog. Bij Exchange Online zie [message trace](exo-message-trace-mailflow). De status (afgeleverd, uitgesteld, mislukt, in quarantaine) bepaalt de volgende stap.
7. **Is het afgeleverd maar niet zichtbaar?** Controleer de map Ongewenste e-mail, quarantaine (zie [quarantaine-diagnose](m365-email-quarantaine-diagnose)) en regels of doorstuuracties in de postbus van de ontvanger.
8. **Alleen naar een bepaald extern domein?** Kijk naar SPF, DKIM en DMARC van het eigen domein en controleer of het verzendende IP-adres een reverse DNS heeft.

## Veelvoorkomende fouten

- **Alleen aan de afzenderkant kijken.** Staat het bericht in de trace als afgeleverd aan de ontvangende server, dan ligt het probleem daarachter.
- **Tijdzone vergeten.** Message traces en logs gebruiken vaak UTC; reken tijden om voor je zoekt.
- **De wachtrij leegmaken om het op te lossen.** Zo gaat bewijs verloren. Noteer eerst de reden van uitstel.
- **Een grote bijlage over het hoofd zien.** Een berichtgrootte-limiet geeft meestal `5.3.4` of `552`.

## Controle achteraf

Stuur een testbericht van dezelfde afzender naar dezelfde ontvanger en volg het in de trace of het log tot de status "afgeleverd" of `250` verschijnt. Laat de ontvanger bevestigen.

## Waarschuwingen

> [!WAARSCHUWING] Forceer op een productiemailserver geen herlevering van de hele wachtrij zonder te weten waarom berichten vastzitten; dat kan een blokkade door de ontvangende partij verergeren.

---
id: http-headers-cookies-inspecteren-curl
title: HTTP-headers, cookies en redirects inspecteren met curl
category: netwerken
subcategory: HTTP en HTTPS diagnose
description: Antwoordheaders, Set-Cookie, Location-redirects en HSTS controleren met curl, inclusief cookies meesturen en de vergelijking tussen HEAD en GET.
kind: procedure
platform: Platformonafhankelijk (curl)
version: curl 7.x en 8.x
difficulty: gemiddeld
tech: [HTTP, HTTPS, curl]
tags: [curl, http headers, set-cookie, cookie, redirect, location, 301, 302, hsts, cache-control, content-type, curl -I, curl -v, curl -D, cookie jar, samesite, httponly, secure, resolve]
wp: [B1-K2-W1, B1-K2-W2]
related: [http-handmatig-testen-curl-nc-openssl, curl-timing-write-out-diagnose, linux-curl-http-redirect-chain, http-5xx-gateway-fouten-502-503-504-diagnose, certificaat-ssl-fouten-diagnosepad]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [301, 302, 307, 308, 401, 403, 404]
source: curl documentatie | https://curl.se/docs/manpage.html | official | niet live gecontroleerd (2026-12)
source: RFC 9110 HTTP Semantics | https://www.rfc-editor.org/rfc/rfc9110 | official | niet live gecontroleerd (2026-12)
---

## Doel

Veel webproblemen zijn zichtbaar in de HTTP-headers: een verkeerde redirect, een cookie dat niet wordt gezet, een cachebeleid dat oude inhoud vasthoudt of een ontbrekende HSTS-header. Met curl lees je die zonder browser, zonder extensies en zonder lokale browsercache.

## Wanneer gebruik je dit?

- Een site stuurt in een lus door (te veel omleidingen).
- Een login blijft hangen omdat het sessiecookie niet terugkomt.
- Je moet bewijzen welke server of proxy een antwoord gaf (`Server`, `Via`, `X-...`-headers).

## Commando's

Alleen headers, via een HEAD-verzoek. Sommige servers antwoorden anders op HEAD dan op GET:

```bash safe
curl -sI https://www.voorbeeld.nl/
```

Headers van een echt GET-verzoek, zonder de inhoud te tonen:

```bash safe
curl -s -D - -o /dev/null https://www.voorbeeld.nl/
```

Redirects volgen en de eindstatus met aantal omleidingen tonen:

```bash safe
curl -sL -o /dev/null -w '%{http_code} %{url_effective} (omleidingen: %{num_redirects})\n' http://voorbeeld.nl/
```

Alleen de redirect zelf bekijken, zonder te volgen:

```bash safe
curl -s -o /dev/null -w '%{http_code} -> %{redirect_url}\n' http://voorbeeld.nl/
```

Cookies bewaren in een bestand en daarna opnieuw meesturen (maakt een lokaal bestand aan):

```bash change
curl -s -c /tmp/cookies.txt -o /dev/null https://www.voorbeeld.nl/login
curl -s -b /tmp/cookies.txt -D - -o /dev/null https://www.voorbeeld.nl/account
```

Een naam testen op een ander IP-adres zonder DNS of hosts-bestand te wijzigen:

```bash safe
curl -sI --resolve www.voorbeeld.nl:443:192.0.2.80 https://www.voorbeeld.nl/
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-I` | HEAD-verzoek, toont alleen headers |
| `-D -` | Schrijft de antwoordheaders naar stdout |
| `-o /dev/null` | Gooit de inhoud weg |
| `-s` | Stil: geen voortgangsmeter |
| `-L` | Volgt redirects |
| `-c bestand` / `-b bestand` | Slaat cookies op / stuurt cookies uit een bestand mee |
| `-w '...'` | Schrijft na afloop variabelen als `%{http_code}` |
| `--resolve host:poort:ip` | Dwingt een IP-adres voor een naam af |
| `-v` | Toont verbindingsdetails en alle headers van verzoek en antwoord |

## Verwachte uitvoer

```text output
HTTP/2 301
location: https://www.voorbeeld.nl/
strict-transport-security: max-age=31536000
set-cookie: sessie=abc123; Path=/; Secure; HttpOnly; SameSite=Lax
cache-control: no-store
```

## Headers lezen

| Header | Waar je op let |
| --- | --- |
| `Location` | Doel van de redirect; staat daar weer de oorspronkelijke URL, dan heb je een lus |
| `Set-Cookie` | Attributen `Secure` (alleen via HTTPS), `HttpOnly` (niet leesbaar voor script), `SameSite`, `Domain`, `Path`, `Max-Age` of `Expires` |
| `Strict-Transport-Security` | Geeft aan dat de browser voortaan alleen HTTPS gebruikt; `max-age` in seconden |
| `Cache-Control` | `no-store` voorkomt opslaan, `max-age=N` bepaalt hoe lang een kopie geldig blijft |
| `Server`, `Via`, `X-Forwarded-...` | Aanwijzing welke tussenstations het antwoord beinvloeden |

## Veelvoorkomende fouten

- **Redirectlus tussen HTTP en HTTPS.** Een loadbalancer die TLS afhandelt en de backend die opnieuw naar HTTPS doorstuurt. Controleer welk station de redirect stuurt.
- **Cookie wordt niet teruggestuurd.** Het cookie heeft `Secure` en je test via HTTP, of `Domain`/`Path` komen niet overeen met de URL.
- **Verschil tussen browser en curl.** De browser stuurt eigen headers (`User-Agent`, `Accept-Language`, cookies). Zet ze desgewenst na met `-H`.
- **HEAD geeft een andere status dan GET.** Gebruik `-D - -o /dev/null` voor een echt GET-verzoek.

## Controle achteraf

Herhaal het verzoek na de wijziging en vergelijk de statuscode, `Location` en cookies met de verwachting. Zet de verwachte waarden in het ticket.

## Waarschuwingen

> [!LET OP] Een cookie-bestand bevat sessiegegevens. Bewaar het niet in een gedeelde map en verwijder het na de test.

---
id: firewall-troubleshooting-methode-log-test-regelvolgorde
title: Firewall-troubleshooting: methode met flowdefinitie, test, log en regelvolgorde
category: netwerken
subcategory: Firewall en segmentatie testen
description: Een vaste werkwijze om te bepalen of een firewall verkeer blokkeert: de flow exact definieren, vanaf de bron testen, timeout van refused onderscheiden, het log raadplegen en de regelvolgorde controleren.
kind: procedure
platform: Platformonafhankelijk
version: Vendor-neutraal
difficulty: gemiddeld
tech: [Firewall, TCP, Troubleshooting]
tags: [firewall, firewall troubleshooting, geblokkeerd, blocked, drop, reject, regelvolgorde, rule order, firewall log, stateful, nat, timeout, connection refused, poort test, nc, test-netconnection, first match, deny any]
wp: [B1-K2-W1, B1-K2-W2]
related: [firewall-zones-dmz-stateful-nat, test-netconnection, segmentatietest-vlan-naar-vlan-matrix, ad-ldap-kerberos-poorten-firewall, windows-firewall-regels, asymmetrische-routing-diagnose, poorten-veelgebruikt, netstat-ss]
rights: Leesrechten op het firewall-log en beheerrechten op de doelserver voor `ss`
status: practice
errorcodes: [Connection timed out, Connection refused]
source: Algemene firewallpraktijk; vendor-neutraal | https://www.rfc-editor.org/rfc/rfc793 | general | niet live gecontroleerd (2026-12)
---

## Doel

"De firewall blokkeert het" is vaak een gok. Met een vaste methode bewijs je binnen enkele minuten of het verkeer de firewall bereikt, wat de firewall ermee doet en of de bestemming luistert.

## Wanneer gebruik je dit?

Een applicatie, share of dienst is niet bereikbaar tussen twee netwerken, er is een firewall of ACL tussen, en je wilt weten waar het verkeer stopt.

## Stap 1: definieer de flow

Schrijf op:

| Veld | Voorbeeld |
| --- | --- |
| Bron (IP en netwerk) | 10.20.30.15 in VLAN 30 |
| Bestemming (IP) | 10.50.0.20 in VLAN 50 |
| Protocol en poort | TCP 443 |
| Richting | Van bron naar bestemming; antwoord volgt automatisch bij een stateful firewall |
| NAT | Wordt een van de adressen vertaald? |

## Stap 2: test vanaf de bron

Gebruik de bron zelf (of een host in hetzelfde segment), niet je eigen laptop in een ander netwerk.

```bash safe
nc -vz -w 3 10.50.0.20 443
```

```powershell safe
Test-NetConnection -ComputerName 10.50.0.20 -Port 443
```

## Stap 3: lees het resultaat

| Resultaat | Waarschijnlijke betekenis |
| --- | --- |
| Verbinding gelukt | Firewall en dienst werken voor deze flow; zoek verder in de applicatie |
| `Connection refused` (snel) | Pakket kwam aan, maar er luistert niets op die poort, of de firewall stuurt actief een reject |
| Time-out (traag, geen antwoord) | Pakket is weggegooid (drop), de route ontbreekt of het antwoord komt niet terug |
| `No route to host` | Routering of ARP, niet de poortfilter; controleer de route van het bronnetwerk |

> [!INFO] Een time-out is geen bewijs dat de firewall blokkeert. Ook een ontbrekende route, een host die uit staat of een asymmetrische antwoordroute (zie [asymmetrische routing](asymmetrische-routing-diagnose)) geeft een time-out.

## Stap 4: controleer de bestemming

Luistert de dienst en op welk adres? Op de doelserver:

```bash safe
ss -tln
```

Luistert de dienst alleen op `127.0.0.1`, dan werkt geen enkele firewallregel. Controleer ook de lokale firewall van de bestemming, zie [Windows Firewall-regels](windows-firewall-regels).

## Stap 5: raadpleeg het firewall-log

Filter op bron-IP, bestemmings-IP en poort rond het tijdstip van je test. Je zoekt:

- een regel met actie `allow` of `deny` en de naam van de regel die het verkeer raakte;
- of het verkeer uberhaupt op de firewall aankomt (geen logregel betekent dat het eerder stopt of dat logging voor die regel uit staat).

## Stap 6: controleer de regelvolgorde

Firewalls beoordelen regels doorgaans van boven naar beneden, de eerste passende regel wint. Een brede `deny` boven je `allow`-regel maakt de `allow` onbereikbaar. Controleer ook:

- zone of interface van bron en bestemming;
- NAT-regels die adressen wijzigen voor of na de filterregel (vendor-afhankelijk);
- of de regel actief en niet verlopen is;
- hit-counters, als de firewall die toont: een teller die niet oploopt betekent dat de regel niet raakt.

## Veelvoorkomende fouten

- **Testen vanaf de verkeerde plek.** Een test vanaf het beheer-VLAN bewijst niets voor het gebruikers-VLAN.
- **Alleen heen bekijken.** Bij niet-stateful ACL's moet het antwoordverkeer ook expliciet toegestaan zijn.
- **Regel toevoegen onderaan.** Staat een `deny any` erboven, dan werkt de nieuwe regel nooit.
- **Alleen ICMP testen.** Ping toestaan zegt niets over TCP 443.

## Controle achteraf

Herhaal de test uit stap 2 en bevestig dat het log nu `allow` toont met de verwachte regelnaam. Noteer de wijziging, de regelnaam en de reden in het changeverslag.

## Waarschuwingen

> [!WAARSCHUWING] Zet voor een test een firewall nooit tijdelijk volledig uit en maak geen `any-any`-regel. Maak een nauwe regel voor precies deze flow en verwijder die als de test klaar is.

---
id: segmentatietest-vlan-naar-vlan-matrix
title: Segmentatie testen: toegangsmatrix van VLAN naar VLAN verifieren
category: netwerken
subcategory: Firewall en segmentatie testen
description: Controleren of netwerksegmentatie werkt zoals ontworpen: een matrix met verwachte toegang opstellen, per VLAN-paar poortentests uitvoeren en afwijkingen vastleggen.
kind: procedure
platform: Platformonafhankelijk (Linux en Windows)
version: nc, nmap en PowerShell Test-NetConnection
difficulty: gevorderd
tech: [VLAN, Firewall, nmap, PowerShell]
tags: [segmentatie testen, vlan naar vlan, toegangsmatrix, firewall regels testen, isolatie, nmap, nc, test-netconnection, gastnetwerk, iot isolatie, segmentation test, reachability matrix, deny test, least privilege]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [firewall-troubleshooting-methode-log-test-regelvolgorde, netwerksegmentatie-ontwerp-vlans-zones, zero-trust-netwerksegmentatie-microsegmentatie, test-netconnection, kwetsbaarheden-scannen-nmap, poorten-veelgebruikt]
rights: Schriftelijke toestemming voor het uitvoeren van poortscans; geen scans op netwerken van derden
status: practice
errorcodes: []
source: Nmap Reference Guide | https://nmap.org/book/man.html | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | niet live gecontroleerd (2026-12)
---

## Doel

Een ontwerp zegt welk verkeer tussen VLAN's is toegestaan. Pas een test laat zien of dat ook zo is. Met een matrix toets je zowel wat moet werken als wat juist geblokkeerd moet zijn.

## Wanneer gebruik je dit?

- Na het invoeren of wijzigen van firewallregels of ACL's tussen VLAN's.
- Bij oplevering van een gast-, IoT- of serversegment.
- Als periodieke controle dat een gasten- of IoT-netwerk geen toegang tot intern heeft.

## Stap 1: stel de matrix op

Leg per bron-segment en bestemming de verwachte toegang vast. Voorbeeld met drie segmenten:

| Van / naar | Gebruikers (VLAN 20) | Servers (VLAN 50) | Gast (VLAN 90) |
| --- | --- | --- | --- |
| Gebruikers | n.v.t. | alleen TCP 443, 445 en 3389 | geen |
| Servers | alleen antwoorden op sessies | n.v.t. | geen |
| Gast | geen | geen | n.v.t. (internet wel) |

## Stap 2: kies een testhost per bron-segment

Gebruik een testhost die echt in het te testen VLAN hangt, met de instellingen van een normale client. Noteer bron-IP en datum.

## Stap 3: test de toegestane en de verboden flows

Een enkele poort testen vanaf Linux (alleen lezen):

```bash safe
nc -vz -w 3 10.50.0.20 443
```

Meerdere poorten tegelijk met nmap (alleen met toestemming). `-Pn` slaat de pingtest over, zodat een host die geen ping beantwoordt niet als uit wordt aangemerkt:

```bash safe
nmap -Pn -p 22,80,443,445,3389 10.50.0.20
```

Dezelfde test in PowerShell vanaf een Windows-testhost:

```powershell safe
foreach ($p in 22,80,443,445,3389) {
  Test-NetConnection -ComputerName 10.50.0.20 -Port $p -WarningAction SilentlyContinue |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
}
```

## Resultaten lezen

| nmap-status | Betekenis |
| --- | --- |
| `open` | Verbinding werd geaccepteerd |
| `closed` | Pakket kwam aan, geen dienst op die poort |
| `filtered` | Geen antwoord; waarschijnlijk een firewall of ACL |

Voor een verboden flow is `filtered` het gewenste resultaat. `closed` betekent dat het verkeer de bestemming bereikte; dat is niet automatisch fout, maar bij een isolatietest wel een aandachtspunt: de firewall liet het pakket door.

## Stap 4: leg afwijkingen vast

Zet per cel van de matrix het werkelijke resultaat naast de verwachting. Elke afwijking wordt een bevinding met bron, bestemming, poort, tijdstip en de firewallregel die het verkeer toeliet of blokkeerde (zie [firewall-troubleshooting](firewall-troubleshooting-methode-log-test-regelvolgorde)).

## Veelvoorkomende fouten

- **Alleen de toegestane flows testen.** Dan merk je niet dat te veel is opengezet.
- **Testen vanaf een host met een uitzonderingsregel.** Een beheer-PC met een eigen allow-regel bewijst niets voor gewone gebruikers.
- **Alleen TCP testen.** UDP-diensten (DNS 53, NTP 123, SNMP 161) vragen een andere test; nmap met `-sU` is traag en vraagt verhoogde rechten.
- **De matrix niet bijwerken** na een legitieme uitzondering.

## Controle achteraf

Bewaar de ingevulde matrix als bewijs bij de wijziging. Herhaal de test na elke grote regelwijziging en na firmware-updates van de firewall.

## Waarschuwingen

> [!WAARSCHUWING] Voer poortscans alleen uit op netwerken waarvoor je schriftelijk toestemming hebt en tijdens een afgesproken venster. Scans kunnen alarmen van beveiligingssystemen veroorzaken of kwetsbare apparaten (IoT, printers) verstoren.

---
id: http-5xx-gateway-fouten-502-503-504-diagnose
title: HTTP 500, 502, 503 en 504 diagnosticeren achter een proxy of loadbalancer
category: netwerken
subcategory: HTTP en HTTPS diagnose
description: Foutcodes uit de 5xx-reeks onderscheiden en de oorzaak vinden: backend down, time-out, overbelasting of fout in de applicatie, met een curl-aanpak die de proxy omzeilt.
kind: troubleshooting
platform: Platformonafhankelijk
version: Algemeen; voorbeelden met curl en nginx-logmeldingen
difficulty: gemiddeld
tech: [HTTP, curl, Reverse proxy]
tags: [502, 503, 504, 500, bad gateway, gateway timeout, service unavailable, internal server error, upstream, backend, loadbalancer, reverse proxy, nginx, health check, 5xx, curl resolve]
wp: [B1-K2-W1, B1-K2-W2]
related: [http-headers-cookies-inspecteren-curl, curl-timing-write-out-diagnose, reverse-proxy-load-balancing-concept, linux-reverse-proxy-nginx-certbot, http-handmatig-testen-curl-nc-openssl, firewall-troubleshooting-methode-log-test-regelvolgorde]
rights: Voor het lezen van proxy- en applicatielogs is toegang tot die servers nodig
status: official
errorcodes: [500, 502, 503, 504]
source: RFC 9110 HTTP Semantics (statuscodes 5xx) | https://www.rfc-editor.org/rfc/rfc9110 | official | niet live gecontroleerd (2026-12)
source: nginx documentatie | https://nginx.org/en/docs/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Een 5xx betekent dat de server (of een tussenstation) het verzoek niet kon afhandelen. Wie het antwoord stuurde, en welk station faalde, bepaalt de aanpak. Dit artikel geeft een volgorde om dat snel te achterhalen.

## Wanneer gebruik je dit?

Een website of API geeft foutpagina's als "Bad Gateway", "Service Unavailable" of "Gateway Timeout", en er staat een reverse proxy, loadbalancer, WAF of CDN voor de applicatie.

## Betekenis per code

| Code | Betekenis | Eerste verdachte |
| --- | --- | --- |
| `500` | Interne fout bij de server die antwoordde | Applicatie zelf: log, recente release, database |
| `502` | Tussenstation kreeg een ongeldig of geen antwoord van de volgende server | Backend crasht, luistert niet of sluit de verbinding |
| `503` | Dienst tijdelijk niet beschikbaar | Overbelasting, onderhoudsmodus, alle backends gemarkeerd als uit |
| `504` | Tussenstation wachtte te lang op de volgende server | Trage backend, trage database, time-out te kort |

## Procedure

1. **Bepaal wie antwoordt.** Kijk naar de headers `Server`, `Via` en eventuele merkspecifieke headers van de proxy of CDN. Zie [HTTP-headers inspecteren](http-headers-cookies-inspecteren-curl).

```bash safe
curl -sI https://www.voorbeeld.nl/
```

2. **Omzeil de voorste laag.** Vraag de backend rechtstreeks, met dezelfde `Host`-header:

```bash safe
curl -s -o /dev/null -w '%{http_code} %{time_total}s\n' -H 'Host: www.voorbeeld.nl' http://10.50.0.21:8080/
```

Werkt dit wel, dan zit het probleem tussen proxy en backend (poort, firewall, time-out, health check). Werkt dit niet, dan faalt de backend zelf.

3. **Meet de duur.** Bij `504` hoort een verzoek dat lang duurt. Met `%{time_starttransfer}` zie je de wachttijd tot het eerste byte, zie [curl-timing](curl-timing-write-out-diagnose).
4. **Lees het log van de proxy.** Bij nginx wijzen meldingen als `connect() failed (111: Connection refused) while connecting to upstream` op een backend die niet luistert, en `upstream timed out (110: Connection timed out) while reading response header from upstream` op een te trage backend.
5. **Controleer de backend.** Draait het proces, luistert het op de verwachte poort (`ss -tln`) en wat zegt het applicatielog op het tijdstip van de fout?
6. **Controleer health checks.** Markeert de loadbalancer alle backends als niet gezond (`503`), controleer dan het pad en de poort van de check en of de backend dat pad beantwoordt met een succescode.
7. **Controleer netwerkpad.** Een firewallregel tussen proxy en backend geeft een time-out; zie [firewall-troubleshooting](firewall-troubleshooting-methode-log-test-regelvolgorde).

## Veelvoorkomende fouten

- **De proxy beschuldigen terwijl de backend crasht.** Test altijd eerst de backend rechtstreeks.
- **De time-out simpelweg verhogen.** Dat verbergt een trage query of een vastgelopen proces. Zoek eerst waarom het verzoek lang duurt.
- **Foutpagina van een CDN voor die van de applicatie aanzien.** Controleer de bron van de foutpagina in de headers.
- **Een `503` na een deployment negeren.** Vaak zijn de backends nog niet gezond verklaard; controleer de health-check-status.

## Controle achteraf

Herhaal het verzoek via de normale ingang tot meerdere opeenvolgende pogingen een `200` geven met een normale responstijd. Controleer ook de loadbalancerstatus: alle backends gezond.

## Waarschuwingen

> [!LET OP] Herstart een backend niet zomaar tijdens een storing zonder eerst log en foutmelding te bewaren; na een herstart is het bewijs vaak weg.

---
id: wpad-pac-proxy-autodetectie-diagnose
title: WPAD en PAC-bestand: automatische proxy-detectie diagnosticeren
category: netwerken
subcategory: Proxy en WPAD
description: Uitzoeken hoe een client zijn proxy vindt (WPAD via DHCP of DNS, of een vaste PAC-URL), het PAC-bestand ophalen en testen en de gebruikelijke oorzaken van trage of mislukte proxy-detectie opsporen.
kind: troubleshooting
platform: Windows 10/11 en Platformonafhankelijk
version: WinHTTP en WinINET; gedrag per applicatie kan verschillen
difficulty: gevorderd
tech: [Proxy, WPAD, PAC, DNS, DHCP]
tags: [wpad, pac, proxy auto config, wpad.dat, automatische proxy, autoconfigurl, dhcp optie 252, proxy detectie, winhttp, internet settings, trage browser, proxy script, FindProxyForURL, netsh winhttp, proxy vinden, proxy autodiscovery]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-proxy-instellingen-diagnose, forward-proxy-transparante-proxy-client-instellingen, dns-vertraging-diagnose-resolvers-timeouts, http-headers-cookies-inspecteren-curl, linux-internet-proxy-environment]
rights: Lezen van instellingen vraagt geen verhoogde rechten; `netsh winhttp` instellen wel
status: practice
errorcodes: []
source: Microsoft Learn - netsh winhttp | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netsh-winhttp | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - proxy- en WPAD-documentatie (hoofdpagina) | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Clients kunnen hun proxy op drie manieren vinden: een vaste proxy, een vaste URL naar een PAC-bestand of automatische detectie (WPAD). Bij een mislukte of trage detectie ervaren gebruikers dat de browser "even blijft hangen" of dat sommige sites niet laden. Dit artikel helpt de gebruikte methode en het PAC-bestand te vinden en te testen.

## Wanneer gebruik je dit?

- Websites laden pas na een vertraging van enkele seconden.
- Een applicatie bereikt internet niet, terwijl de browser dat wel doet (of omgekeerd).
- Je moet vaststellen welke proxy een client werkelijk gebruikt.

## Begrippen

| Begrip | Uitleg |
| --- | --- |
| WinINET | Proxyinstellingen van de gebruiker (Internet Opties, browser) |
| WinHTTP | Systeembrede proxy voor diensten en sommige programma's; apart instellen |
| PAC-bestand | JavaScript-bestand met een functie `FindProxyForURL(url, host)` die per URL een proxy of `DIRECT` teruggeeft |
| WPAD | Automatische detectie: de client zoekt via DHCP (optie 252) of via de DNS-naam `wpad.<domein>` naar een PAC-bestand, vaak `wpad.dat` |

## Commando's

Wat gebruikt WinHTTP (systeem en veel diensten)?

```cmd safe
netsh winhttp show proxy
```

Wat staat er in de gebruikersinstellingen? De waarden `ProxyEnable`, `ProxyServer`, `AutoConfigURL` en `AutoDetect` staan onder deze sleutel:

```powershell safe
Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' |
  Select-Object ProxyEnable, ProxyServer, AutoConfigURL, AutoDetect
```

Bestaat de WPAD-naam in DNS en waar wijst hij heen?

```powershell safe
Resolve-DnsName -Name wpad.voorbeeld.local -Type A
```

PAC-bestand ophalen en bekijken:

```bash safe
curl -sv http://wpad.voorbeeld.local/wpad.dat
```

## Verwachte uitvoer

```text output
Current WinHTTP proxy settings:

    Direct access (no proxy server).
```

Een PAC-bestand begint er bijvoorbeeld zo uit te zien:

```text output
function FindProxyForURL(url, host) {
  if (isPlainHostName(host) || dnsDomainIs(host, ".voorbeeld.local")) return "DIRECT";
  return "PROXY proxy01.voorbeeld.local:3128";
}
```

## Procedure

1. Stel vast of de client automatische detectie, een vaste PAC-URL of een vaste proxy gebruikt (registerwaarden hierboven).
2. Haal bij een PAC-URL of WPAD het bestand zelf op met `curl`. Controleer HTTP-status `200` en een inhoud die op JavaScript lijkt. Een foutpagina of een HTML-pagina betekent dat de client geen geldig script krijgt.
3. Controleer bij WPAD de DNS-naam `wpad.<domein>`. Bestaat die niet, dan valt de client terug op rechtstreeks verkeer of op DHCP-optie 252, afhankelijk van de instelling.
4. Controleer of de proxy in het PAC-bestand bereikbaar is, bijvoorbeeld `Test-NetConnection proxy01.voorbeeld.local -Port 3128`.
5. Vergelijk gedrag per applicatie: gebruikt de applicatie WinINET (gebruikersinstelling) of WinHTTP (systeem)?

## Veelvoorkomende fouten

- **Trage start van de browser.** WPAD-detectie loopt in een time-out omdat `wpad` niet bestaat en niet geblokkeerd wordt. Zet een vaste `AutoConfigURL` of schakel automatische detectie uit via beleid.
- **Dienst bereikt internet niet, browser wel.** WinHTTP staat op rechtstreeks verkeer terwijl alleen de gebruikersproxy is ingesteld.
- **PAC-bestand met een verkeerd MIME-type of een inlogpagina.** De client kan het script niet uitvoeren.
- **Een uitzondering ontbreekt voor interne namen** zodat interne sites via de proxy lopen en niet bereikbaar zijn.

## Controle achteraf

Open na de wijziging een nieuwe browsersessie, laad een extern en een interne site en controleer in de proxylogs of het verkeer via het verwachte pad loopt. Zie ook [Windows-proxyinstellingen](windows-proxy-instellingen-diagnose).

## Waarschuwingen

> [!WAARSCHUWING] Laat een client niet blind vertrouwen op een niet-bestaande WPAD-naam. Een kwaadwillende die die naam registreert, kan verkeer naar een eigen proxy sturen. Maak de naam zelf aan of schakel automatische detectie uit en gebruik een vaste PAC-URL.

---
id: dns-negatieve-caching-nxdomain-soa-minimum
title: DNS negatieve caching: waarom een nieuwe naam nog niet werkt (NXDOMAIN en SOA)
category: netwerken
subcategory: DNS troubleshooting
description: Uitleggen waarom een naam die net is aangemaakt nog steeds NXDOMAIN geeft: negatieve caching volgens de SOA-waarden, hoe je de duur bepaalt en hoe je caches legt.
kind: concept
platform: Platformonafhankelijk
version: RFC 2308; clientgedrag per besturingssysteem
difficulty: gemiddeld
tech: [DNS, dig, PowerShell]
tags: [negatieve caching, negative caching, nxdomain, soa minimum, soa ttl, dns cache, nieuw record werkt niet, dns propagatie, resolvectl flush-caches, flushdns, naam niet gevonden, dns wijziging, ttl]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-cache-legen-windows, dns-recordtypen-uitleg, nslookup-dig, dns-werkt-niet-diagnosepad, dns-vertraging-diagnose-resolvers-timeouts, dig-opties-trace-short-norecurse]
rights: Geen verhoogde rechten nodig voor opvragen; cache legen op resolver kan beheer vragen
status: official
errorcodes: [NXDOMAIN]
source: RFC 2308 Negative Caching of DNS Queries | https://www.rfc-editor.org/rfc/rfc2308 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een DNS-resolver onthoudt niet alleen positieve antwoorden maar ook het antwoord "deze naam bestaat niet" (NXDOMAIN). Maak je een record aan nadat iemand het al opvroeg, dan blijft die iemand nog een tijd NXDOMAIN zien. Dit is geen storing maar negatieve caching.

## Wanneer gebruik je dit?

- Een net aangemaakt A-record werkt voor sommige clients wel en voor andere niet.
- Een naam gaf eerder een fout (typfout, nog niet bestaand) en blijft die geven na aanmaken.
- Je plant een DNS-wijziging en wilt weten hoe lang oude "bestaat niet"-antwoorden blijven hangen.

## Hoe het werkt

De duur van een negatief antwoord komt uit het SOA-record van de zone. Volgens RFC 2308 geldt het kleinste van de TTL van het SOA-record en het veld `MINIMUM` (het laatste getal in het SOA-record) als negatieve TTL. Een resolver die een NXDOMAIN ontving, geeft dat antwoord tot die tijd opnieuw zonder de server te vragen.

## Commando's

SOA-record van de zone opvragen:

```bash safe
dig SOA voorbeeld.nl +short
```

```text output
ns1.voorbeeld.nl. hostmaster.voorbeeld.nl. 2026120201 3600 600 1209600 900
```

De velden zijn in volgorde: primaire server, beheerdersmailadres, serienummer, refresh, retry, expire en tot slot de minimum-/negatieve TTL (hier 900 seconden). Opvragen van de naam bij de gezaghebbende server, die de cache van resolvers omzeilt:

```bash safe
dig www.voorbeeld.nl A @ns1.voorbeeld.nl +short
```

Resultaat via de eigen resolver (cache inbegrepen):

```powershell safe
Resolve-DnsName -Name www.voorbeeld.nl -Type A
```

Caches legen op de client:

```cmd change
ipconfig /flushdns
```

```bash change admin
resolvectl flush-caches
```

## Beoordelen

1. Geeft de gezaghebbende server het record wel? Zo ja, dan is het een cacheprobleem bij een resolver of client.
2. Bepaal de negatieve TTL uit het SOA-record. Dat is de maximale wachttijd voor resolvers die het NXDOMAIN al hadden.
3. Leeg de cache op de client en op de eigen resolver als dat is toegestaan. Resolvers van derden (providers, publieke resolvers) kun je niet legen; daar moet je wachten.

## Veelvoorkomende fouten

- **Aannemen dat het record niet is aangemaakt.** Controleer eerst bij de gezaghebbende server.
- **Alleen de Windows-cache legen.** De resolver van het netwerk kan het negatieve antwoord ook nog hebben.
- **Een zeer hoge minimum-TTL instellen** voor het gemak. Een lage waarde maakt nieuwe records sneller zichtbaar.

## Controle achteraf

Vraag de naam opnieuw via de resolver die de gebruiker gebruikt, en bevestig het juiste adres. Noteer in het wijzigingsverzoek de oude en nieuwe TTL-waarden.

## Waarschuwingen

> [!VERIFIEER] De standaardduur van negatieve caching in een specifieke Windows-client is instelbaar en kan per versie verschillen. Controleer die waarde in de documentatie van de gebruikte versie voordat je erop rekent.

---
id: dns-vertraging-diagnose-resolvers-timeouts
title: DNS-vertraging diagnosticeren: trage opzoekingen, time-outs en resolver-volgorde
category: netwerken
subcategory: DNS troubleshooting
description: Meten hoe lang DNS-opzoekingen duren, uitzoeken welke resolver traag of onbereikbaar is en de effecten van zoeksuffixen en AAAA-opzoekingen herkennen.
kind: troubleshooting
platform: Platformonafhankelijk (Linux en Windows)
version: dig, getent en PowerShell
difficulty: gevorderd
tech: [DNS, dig, PowerShell]
tags: [dns traag, dns vertraging, dns time-out, resolver, query time, dig stats, resolv.conf, timeout, attempts, search suffix, ndots, aaaa, eerste dns server down, measure-command, trage naamresolutie, dns latency]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-werkt-niet-diagnosepad, nslookup-dig, dig-opties-trace-short-norecurse, dns-negatieve-caching-nxdomain-soa-minimum, trage-netwerkverbinding-diagnosepad, wpad-pac-proxy-autodetectie-diagnose]
rights: Geen verhoogde rechten nodig
status: practice
errorcodes: [SERVFAIL, timed out]
source: BIND 9 dig documentatie | https://bind9.readthedocs.io/en/latest/manpages.html | official | niet live gecontroleerd (2026-12)
source: Linux man-page resolv.conf | https://man7.org/linux/man-pages/man5/resolv.conf.5.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers melden "alles is traag", maar de meting laat zien dat de verbinding prima is en elke eerste opzoeking enkele seconden duurt. Dit artikel isoleert vertraging in DNS van vertraging in het netwerk of de applicatie.

## Wanneer gebruik je dit?

- Pagina's blijven even "naam opzoeken" tonen en laden daarna snel.
- Een eerste verbinding duurt seconden, volgende verbindingen niet.
- Een server met meerdere DNS-servers is soms trager na een DNS-server-storing.

## Commando's

Duur van een opzoeking via de ingestelde resolver:

```bash safe
dig www.voorbeeld.nl +stats | grep -E "Query time|SERVER"
```

Dezelfde vraag aan elke ingestelde DNS-server apart, met korte time-out zodat een dode server snel opvalt:

```bash safe
dig www.voorbeeld.nl @10.0.0.53 +time=2 +tries=1 | grep -E "Query time|status"
dig www.voorbeeld.nl @10.0.0.54 +time=2 +tries=1 | grep -E "Query time|status"
```

Duur van de volledige naamresolutie zoals een applicatie die gebruikt (inclusief zoeksuffixen en hosts):

```bash safe
time getent hosts www.voorbeeld.nl
```

Windows:

```powershell safe
Measure-Command { Resolve-DnsName -Name www.voorbeeld.nl -Type A } | Select-Object TotalMilliseconds
Get-DnsClientServerAddress -AddressFamily IPv4
```

## Verwachte uitvoer

```text output
;; Query time: 2 msec
;; SERVER: 10.0.0.53#53(10.0.0.53) (UDP)
```

Een resolver die niet antwoordt, geeft bij `+time=2 +tries=1` zoiets als:

```text output
;; communications error to 10.0.0.54#53: timed out
;; no servers could be reached
```

## Beoordelen

1. **Eerste opzoeking traag, daarna snel:** cache-effect. Dit wijst op een trage upstream of de verkeerde bovenliggende resolver.
2. **Een van twee DNS-servers antwoordt niet:** clients proberen de ingestelde servers op volgorde en wachten bij een dode eerste server telkens een time-out. Op Linux geldt bij glibc standaard een time-out van 5 seconden en 2 pogingen per server, instelbaar met `options timeout:` en `attempts:` in `/etc/resolv.conf`.
3. **Zoeksuffixen:** voor een naam zonder punt probeert de client meerdere suffixen voordat hij de kale naam vraagt. Elke mislukte poging kost tijd. Gebruik de volledige naam met afsluitende punt om dit te testen.
4. **AAAA-opzoekingen:** een resolver die op AAAA-vragen niet of traag antwoordt, vertraagt clients die IPv4 en IPv6 samen vragen. Vergelijk `dig AAAA` met `dig A`.

## Veelvoorkomende fouten

- **Alleen met `nslookup` of `ping` meten.** Dat gebruikt niet hetzelfde pad als de applicatie; meet ook met `getent hosts` of `Resolve-DnsName`.
- **De volgorde van de DNS-servers over het hoofd zien.** De eerste server wordt eerst gevraagd; een trage of dode primaire server vertraagt alles.
- **Alleen de client onderzoeken** terwijl de interne DNS-server zelf traag doorverwijst naar een slechte forwarder.

## Controle achteraf

Meet opnieuw met dezelfde commando's en vergelijk de `Query time` en de totale duur met de eerste meting. Leg de verbetering vast in het ticket.

## Waarschuwingen

> [!TIP] Zet bij een storing van een DNS-server de dode server uit de DHCP-scope of uit de clientinstelling, in plaats van alleen de time-out te verhogen. Zo verdwijnt de vertraging bij iedereen.

---
id: smb-verbinding-testen-smbclient-poort-445
title: SMB-verbinding testen: poort 445, smbclient en Windows-foutcodes
category: netwerken
subcategory: SMB NFS en bestandsdiensten
description: Een SMB-share bereikbaarheid en toegang stap voor stap testen met Test-NetConnection en smbclient en de bijbehorende Windows-foutnummers en NT_STATUS-meldingen interpreteren.
kind: procedure
platform: Windows 10/11 en Linux (smbclient)
version: smbclient uit Samba 4.x; Windows SMB-client
difficulty: gemiddeld
tech: [SMB, Samba, PowerShell]
tags: [smb, smbclient, poort 445, cifs, netwerkshare, net use, systeemfout 53, systeemfout 67, 1219, 1326, NT_STATUS_LOGON_FAILURE, NT_STATUS_BAD_NETWORK_NAME, NT_STATUS_ACCESS_DENIED, get-smbconnection, share testen, bestandsserver]
wp: [B1-K2-W1, B1-K2-W2]
related: [netwerkshares-net-use-smbshare, windows-server-smb-signing-diagnose, test-netconnection, ad-ldap-kerberos-poorten-firewall, wireshark-scenario-trage-smb-bestandsoverdracht, firewall-troubleshooting-methode-log-test-regelvolgorde]
rights: Geen verhoogde rechten voor tests met gebruikersaccount; het gebruikte account heeft recht op de share nodig
status: practice
errorcodes: [53, 67, 5, 1219, 1326, NT_STATUS_LOGON_FAILURE, NT_STATUS_BAD_NETWORK_NAME, NT_STATUS_ACCESS_DENIED, NT_STATUS_IO_TIMEOUT]
source: Samba smbclient man-page | https://www.samba.org/samba/docs/current/man-html/smbclient.1.html | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Get-SmbConnection | https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbconnection | official | niet live gecontroleerd (2026-12)
---

## Doel

Een fileserver is "niet bereikbaar": maar waar zit het probleem? Netwerk, naamresolutie, firewall, authenticatie of rechten op de share? Test per laag, van onder naar boven.

## Wanneer gebruik je dit?

- Een gebruiker kan een share niet openen of krijgt een foutmelding bij `net use`.
- Je valideert een nieuwe share, firewallregel of VLAN-koppeling.
- Je wilt vanaf Linux testen of een Windows-share toegankelijk is.

## Stappen

**1. Naam en poort.** Eerst DNS en TCP 445:

```powershell safe
Resolve-DnsName -Name fs01.voorbeeld.local
Test-NetConnection -ComputerName fs01.voorbeeld.local -Port 445
```

Voor Linux:

```bash safe
nc -vz -w 3 fs01.voorbeeld.local 445
```

**2. Shares tonen.** `smbclient -L` laat de beschikbare shares zien en vraagt om het wachtwoord:

```bash safe
smbclient -L //fs01.voorbeeld.local -U jan.devries
```

**3. Een share openen en een mapinhoud tonen.** Het commando met `-c` voert een opdracht uit en sluit weer af:

```bash safe
smbclient //fs01.voorbeeld.local/data -U jan.devries -c 'ls'
```

Een bepaald protocolniveau afdwingen om protocolproblemen te isoleren:

```bash safe
smbclient //fs01.voorbeeld.local/data -U jan.devries -m SMB3 -c 'ls'
```

**4. Vanaf Windows: bestaande verbindingen bekijken.**

```powershell safe
Get-SmbConnection
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-L //server` | Toont de shares |
| `-U gebruiker` | Gebruikersnaam; wachtwoord wordt gevraagd |
| `-c 'opdracht'` | Voert een smbclient-opdracht uit |
| `-m SMB3` | Beperkt het maximale protocolniveau |

> [!LET OP] Zet het wachtwoord niet in het commando; het komt dan in de shell-geschiedenis en de procestabel te staan. Laat smbclient ernaar vragen.

## Fouten lezen

| Melding | Waarschijnlijke oorzaak |
| --- | --- |
| Windows systeemfout 53 (netwerkpad niet gevonden) | Naamresolutie of bereikbaarheid van de server; poort 445 geblokkeerd |
| Windows systeemfout 67 (netwerknaam niet gevonden) | Server bereikbaar, maar de share bestaat niet of de naam is onjuist |
| Windows systeemfout 5 / `NT_STATUS_ACCESS_DENIED` | Verbonden en aangemeld, maar geen recht op share of map |
| Windows systeemfout 1326 / `NT_STATUS_LOGON_FAILURE` | Onjuiste gebruikersnaam of wachtwoord |
| Windows systeemfout 1219 | Er bestaat al een verbinding met de server onder andere referenties; verbreek die eerst |
| `NT_STATUS_BAD_NETWORK_NAME` | Share bestaat niet |
| `NT_STATUS_IO_TIMEOUT` of `NT_STATUS_HOST_UNREACHABLE` | Geen antwoord op poort 445; firewall of route |

## Veelvoorkomende fouten

- **Alleen ping testen.** ICMP zegt niets over TCP 445.
- **Naam en IP-adres niet vergelijken.** Werkt het IP-adres wel en de naam niet, dan is het een DNS-probleem; bovendien gebruikt Kerberos de naam.
- **Rechten op share en NTFS verwarren.** Beide moeten de toegang toestaan; de strengste bepaalt.
- **Oude verbindingen laten staan.** Controleer `Get-SmbConnection` en `net use` bij fout 1219.

## Controle achteraf

Open de share opnieuw met het juiste account en bevestig mapinhoud en lees- en schrijfrechten volgens het ontwerp. Zie voor het mappen van shares [netwerkshares met net use en SmbShare](netwerkshares-net-use-smbshare).

## Waarschuwingen

> [!INFO] Poort 139 (NetBIOS) wordt door moderne clients meestal niet gebruikt; test poort 445. Blokkeer SMB nooit vanaf het internet.

---
id: ftp-sftp-handmatig-testen-curl-openssl
title: FTP, FTPS en SFTP handmatig testen (poorten, passief, TLS)
category: netwerken
subcategory: Protocollen handmatig testen
description: Een FTP-, FTPS- of SFTP-server testen met nc, curl, openssl s_client en sftp, met uitleg van de statuscodes 220, 230, 530, 550 en 425 en het verschil tussen actieve en passieve modus.
kind: procedure
platform: Platformonafhankelijk (Linux, macOS, Git Bash)
version: curl 7.x en 8.x; OpenSSH sftp; OpenSSL 1.1.1 en 3.x
difficulty: gemiddeld
tech: [FTP, FTPS, SFTP, curl, OpenSSL]
tags: [ftp, ftps, sftp, ftp testen, passieve modus, active mode, poort 21, poort 22, 220, 230, 530, 550, 425, 227, curl ftp, starttls ftp, sftp testen, ftp firewall, file transfer]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-scp-sftp-bestanden-overzetten, linux-sftp-chroot-checklist, smtp-handmatig-testen-openssl-s-client, http-handmatig-testen-curl-nc-openssl, poorten-veelgebruikt, firewall-troubleshooting-methode-log-test-regelvolgorde]
rights: Geen verhoogde rechten; een account op de server is nodig voor inloggen
status: official
errorcodes: [220, 227, 230, 331, 425, 530, 550]
source: RFC 959 File Transfer Protocol | https://www.rfc-editor.org/rfc/rfc959 | official | niet live gecontroleerd (2026-12)
source: curl man-page | https://curl.se/docs/manpage.html | official | niet live gecontroleerd (2026-12)
---

## Doel

FTP-problemen zitten vaak in de scheiding tussen de besturingsverbinding (poort 21) en de dataverbinding, die bij elke bestandslijst of overdracht apart wordt geopend. SFTP daarentegen is een onderdeel van SSH en gebruikt een enkele verbinding op poort 22. Dit artikel toont per variant hoe je verbinding, aanmelding en overdracht test.

## Wanneer gebruik je dit?

- Inloggen lukt, maar een bestandslijst blijft hangen (typisch een data- of firewallprobleem bij FTP).
- Een leverancier moet bestanden uploaden en je wilt de server vooraf testen.
- Je wilt weten of een server FTP met TLS ondersteunt.

## Verschillen

| Variant | Poort | Kenmerk |
| --- | --- | --- |
| FTP | 21 (control) | Onversleuteld; wachtwoord in leesbare tekst |
| FTPS expliciet | 21 | Start onversleuteld en schakelt met `AUTH TLS` naar TLS |
| FTPS impliciet | vaak 990 | Direct TLS |
| SFTP | 22 | Onderdeel van SSH, niet verwant aan FTP |

## Commando's

De bannerregel (alleen verbinden en lezen; sluit met Ctrl-C):

```bash safe
nc -v ftp.voorbeeld.nl 21
```

FTP-bestandslijst met curl, inloggen met prompt voor het wachtwoord:

```bash safe
curl -v --user jan.devries ftp://ftp.voorbeeld.nl/
```

FTPS expliciet: TLS afdwingen. Gaat dit mis, dan ondersteunt de server geen TLS of is het certificaat ongeldig:

```bash safe
curl -v --ssl-reqd --user jan.devries ftp://ftp.voorbeeld.nl/
```

Het TLS-certificaat van een FTPS-server bekijken:

```bash safe
openssl s_client -starttls ftp -connect ftp.voorbeeld.nl:21
```

SFTP interactief openen:

```bash safe
sftp -P 22 jan.devries@sftp.voorbeeld.nl
```

Bij problemen met SFTP: de SSH-verbinding met meer detail bekijken:

```bash safe
ssh -vv -p 22 jan.devries@sftp.voorbeeld.nl
```

## Antwoordcodes

| Code | Betekenis |
| --- | --- |
| `220` | Server klaar (banner) |
| `230` | Aanmelding gelukt |
| `331` | Gebruikersnaam geaccepteerd, wachtwoord nodig |
| `530` | Aanmelding mislukt |
| `550` | Bestand of map niet beschikbaar, of geen rechten |
| `227` | Passieve modus: server noemt IP-adres en poort voor de dataverbinding |
| `425` | Dataverbinding kan niet worden geopend |

## Passief en actief

Bij passieve modus opent de client de dataverbinding naar een poort die de server noemt. De server moet daarvoor een poortbereik openen in zijn firewall en het juiste extern IP-adres melden. Bij actieve modus opent de server een verbinding terug naar de client; dat werkt zelden door NAT en firewalls.

## Veelvoorkomende fouten

- **Aanmelding lukt, lijst hangt of `425`.** De dataverbinding wordt geblokkeerd of de server meldt een intern IP-adres achter NAT. Controleer het passieve poortbereik in de serverconfiguratie en op de firewall.
- **`530` bij een bestaand account.** Controleer wachtwoord, accountstatus en of de server TLS vereist voor aanmelden.
- **FTP en SFTP verwisselen.** SFTP praat SSH; een FTP-client op poort 22 werkt niet.
- **Certificaatfout bij FTPS.** Controleer de naam en keten, zie [certificaatfouten-diagnose](certificaat-ssl-fouten-diagnosepad).

## Controle achteraf

Upload een klein testbestand, lees het terug en vergelijk de grootte. Verwijder het testbestand, zoals afgesproken met de eigenaar van de server.

## Waarschuwingen

> [!WAARSCHUWING] Gewone FTP stuurt gebruikersnaam en wachtwoord onversleuteld over het netwerk. Gebruik FTPS of SFTP voor alles buiten een vertrouwd testnetwerk.

---
id: dhcp-testen-discover-offer-nmap-tcpdump
title: DHCP testen en afluisteren: DORA-uitwisseling, nmap broadcast-dhcp-discover en tcpdump
category: netwerken
subcategory: Protocollen handmatig testen
description: Controleren welke DHCP-servers reageren en welke configuratie ze aanbieden: de DORA-uitwisseling herkennen, een DISCOVER sturen met nmap en meeluisteren met tcpdump of Wireshark.
kind: procedure
platform: Linux en Windows (clientzijde)
version: nmap 7.x met NSE; tcpdump 4.x
difficulty: gevorderd
tech: [DHCP, nmap, tcpdump]
tags: [dhcp testen, dhcp discover, dhcp offer, dora, broadcast-dhcp-discover, nmap, tcpdump poort 67, dhcp server test, dhcp scope, dhcp optie, apipa, dhcp relay, dhcp antwoord, dhclient, rogue dhcp, wireshark dhcp]
wp: [B1-K2-W1, B1-K2-W2]
related: [dhcp-probleem-169-254-diagnosepad, rogue-dhcp-dhcp-snooping, cisco-dhcp-server-relay-ip-helper, wireshark-oefeningen-dns-dhcp-tcp, wireshark-tcpdump-filters, ipconfig-ip-configuratie]
rights: Verhoogde rechten nodig voor tcpdump en nmap met rauwe sockets; toestemming van de netwerkbeheerder
status: practice
errorcodes: [169.254.x.x]
source: RFC 2131 Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | niet live gecontroleerd (2026-12)
source: Nmap NSE-documentatie | https://nmap.org/nsedoc/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Bij een client zonder adres of met een vreemd adres wil je weten: bereikt de aanvraag een DHCP-server, wie antwoordt en wat wordt er aangeboden? Dit artikel toont hoe je dat zonder wijziging van de client zichtbaar maakt.

## Wanneer gebruik je dit?

- Clients krijgen een `169.254.x.x`-adres (APIPA).
- Je vermoedt dat er meer dan een DHCP-server antwoordt.
- Je controleert na een wijziging van relay of scope of de juiste opties worden aangeboden.

## De uitwisseling

DHCP gebruikt vier stappen, ook wel DORA genoemd:

| Stap | Bericht | Richting |
| --- | --- | --- |
| 1 | DISCOVER | Client zoekt een server (broadcast, UDP 68 naar 67) |
| 2 | OFFER | Server biedt een adres en opties aan (UDP 67 naar 68) |
| 3 | REQUEST | Client kiest een aanbod |
| 4 | ACK | Server bevestigt de lease |

## Commando's

Meeluisteren naar DHCP-verkeer op de interface (alleen lezen, vraagt verhoogde rechten):

```bash safe admin
tcpdump -ni eth0 -vv 'udp and (port 67 or port 68)'
```

Een DISCOVER sturen en de aanbiedingen tonen. De server reserveert voor korte tijd een adres, maar de client neemt de lease niet over:

```bash change admin
nmap --script broadcast-dhcp-discover -e eth0
```

Vanaf een Windows-client de huidige lease en server zien (alleen lezen):

```cmd safe
ipconfig /all
```

## Verwachte uitvoer

Het nmap-script toont per ontvangen aanbod onder meer het aangeboden IP-adres en de server-identificatie (voorbeeld, velden kunnen per versie verschillen):

```text output
| broadcast-dhcp-discover:
|   Response 1 of 1:
|     IP Offered: 192.168.10.57
|     DHCP Message Type: DHCPOFFER
|     Server Identifier: 192.168.10.1
|     Subnet Mask: 255.255.255.0
|     Router: 192.168.10.1
|     Domain Name Server: 192.168.10.10
```

## Beoordelen

1. **Geen OFFER:** de DISCOVER bereikt geen server (relay ontbreekt, VLAN-fout, scope vol of server uit) of het antwoord komt niet terug. Luister aan beide kanten van de relay.
2. **OFFER van een onverwachte server:** er draait een tweede (ongeautoriseerde) DHCP-server. Noteer het Server Identifier en zie [rogue DHCP en DHCP snooping](rogue-dhcp-dhcp-snooping).
3. **Meerdere OFFER's met dezelfde inhoud:** twee servers bedienen dezelfde scope, bijvoorbeeld een failoverpaar of een dubbele configuratie.
4. **Verkeerde opties:** controleer router, DNS-servers, domeinnaam en lease-tijd in het aanbod.

## Veelvoorkomende fouten

- **Testen op de verkeerde interface** of in het verkeerde VLAN. Het DISCOVER-bereik is het VLAN waarin je test.
- **Verwachten dat een relay iets toont.** Het relay (IP-helper) zet het verzoek door met het relay-adres in `giaddr`; kijk daarom ook op het servernetwerk.
- **DHCP snooping op de switch** kan testverkeer van een niet-vertrouwde poort laten vallen.

## Controle achteraf

Laat een testclient een nieuw adres vragen (`ipconfig /renew` of een herstart van de interface) en controleer in `ipconfig /all` dat server, adres, gateway en DNS overeenkomen met het verwachte aanbod.

## Waarschuwingen

> [!LET OP] Gebruik DISCOVER-tests alleen op netwerken waarvoor je beheerrechten of toestemming hebt. Op een volle scope kan elk testverzoek een adres tijdelijk bezet houden.

---
id: wireshark-scenario-trage-smb-bestandsoverdracht
title: Wireshark-scenario: trage SMB-bestandsoverdracht analyseren
category: netwerken
subcategory: Wireshark-scenario's
description: Een trage bestandsshare analyseren in een capture: SMB2-responstijden, chatty gedrag met veel kleine opdrachten, TCP-problemen en foutstatussen onderscheiden.
kind: troubleshooting
platform: Platformonafhankelijk (Wireshark en tshark)
version: Wireshark 3.x en 4.x; veldnamen kunnen per versie verschillen
difficulty: gevorderd
tech: [Wireshark, SMB, TCP]
tags: [wireshark, smb2, trage share, bestandsoverdracht traag, smb2.time, service response time, tcp retransmissie, zero window, query directory, chatty protocol, signing, wireshark scenario, trage fileserver, smb analyse, nt_status]
wp: [B1-K2-W1, B1-K2-W2]
related: [smb-verbinding-testen-smbclient-poort-445, wireshark-tcpdump-filters, tcp-retransmissies-diagnose, tcp-zero-window-diagnose, windows-server-smb-signing-diagnose, packet-capture-werkwijze-capture-punt-en-profiel]
rights: Toestemming voor het vastleggen van verkeer; capture bevat mogelijk bestandsnamen
status: practice
errorcodes: [STATUS_ACCESS_DENIED, STATUS_LOGON_FAILURE, STATUS_OBJECT_NAME_NOT_FOUND]
source: Wireshark documentatie | https://www.wireshark.org/docs/ | official | niet live gecontroleerd (2026-12)
source: Wireshark SMB2-protocolpagina | https://wiki.wireshark.org/SMB2 | official | niet live gecontroleerd (2026-12)
---

## Doel

"Het kopieren van een map duurt eeuwen." Dit scenario laat zien hoe je in een packet capture bepaalt of de vertraging bij het netwerk (verlies, vertraging), de server (traag antwoord) of het gedrag van de client (heel veel kleine opdrachten) zit.

## Wanneer gebruik je dit?

- Een share is traag, terwijl een iperf-test een goede doorvoer laat zien.
- Veel kleine bestanden gaan veel trager dan een groot bestand.
- Verschil tussen locaties of tussen clients voor dezelfde share.

## Voorbereiding

Leg de capture vast op de client (of de server) tijdens een reproduceerbare actie, zie [packet-capturewerkwijze](packet-capture-werkwijze-capture-punt-en-profiel). Beperk de capture tot de server, bijvoorbeeld met het capturefilter `host 10.50.0.20 and tcp port 445`.

## Stappen in Wireshark

1. **Controleer eerst het netwerk.** Filter op `tcp.analysis.retransmission || tcp.analysis.zero_window || tcp.analysis.lost_segment`. Veel treffers wijzen op een netwerkprobleem; zie [TCP-retransmissies](tcp-retransmissies-diagnose) en [zero window](tcp-zero-window-diagnose).
2. **Zoek foutstatussen.** Filter op `smb2.nt_status != 0`. Veelvoorkomende uitkomsten zijn `STATUS_ACCESS_DENIED`, `STATUS_LOGON_FAILURE` en `STATUS_OBJECT_NAME_NOT_FOUND`. Een enkele "object niet gevonden" bij het controleren van een bestaan is normaal; duizenden zijn dat niet.
3. **Meet responstijden van de server.** Filter op `smb2.time > 0.5` om antwoorden langer dan een halve seconde te vinden. Zet het veld `smb2.time` als kolom. Trage antwoorden op leesopdrachten wijzen op de server (schijf, virusscanner) of op het netwerk.
4. **Bekijk de verdeling per opdracht.** Via Statistics > Service Response Time > SMB2 zie je per opdracht (Create, Read, Write, QueryDirectory, Close) aantal, gemiddelde en maximale responstijd.
5. **Herken chatty gedrag.** Veel opeenvolgende `Create`-, `QueryDirectory`- en `Close`-opdrachten met elk een kleine inhoud betekent dat de client per bestand meerdere rondes doet. Bij hoge latentie (WAN) maakt dat het kopieren traag, ook al is de bandbreedte groot.
6. **Controleer grootte per overdracht.** Zijn `Read`/`Write`-opdrachten klein terwijl het bestand groot is, dan is de doorvoer beperkt door het aantal rondes in plaats van door de lijn.

## Tshark-voorbeeld

Een snelle telling van SMB2-commando's uit een bestaande capture (alleen lezen):

```bash safe
tshark -r smb-traag.pcapng -Y smb2 -T fields -e smb2.cmd | sort | uniq -c | sort -rn
```

Een getal in `smb2.cmd` is de opdrachtcode: onder meer 0 negotiate, 1 session setup, 3 tree connect, 5 create, 6 close, 8 read, 9 write en 14 query directory.

## Interpretatie

| Waarneming | Waarschijnlijke oorzaak |
| --- | --- |
| Veel retransmissies of zero windows | Netwerk of ontvangende host (CPU, buffers) |
| Hoge `smb2.time` voor Read of Write | Serverkant: opslag, antivirus, CPU |
| Hoge `smb2.time` voor Create of QueryDirectory | Zware mappen, rechtencontroles of antivirus |
| Heel veel kleine opdrachten | Gedrag van applicatie of client; latentie versterkt het |
| Lange pauze voor sessieopbouw | Naamresolutie of Kerberos/NTLM-probleem vooraf; zie [SMB-test](smb-verbinding-testen-smbclient-poort-445) |

## Veelvoorkomende fouten

- **Alleen kijken naar bandbreedte.** Een trage share kan een latentieprobleem zijn.
- **Capture op de verkeerde plek.** Een capture op de client toont wat de client ervaart; vergelijk zo nodig met een capture op de server.
- **Versleuteld verkeer.** Bij SMB-encryptie zie je de inhoud van opdrachten niet; je blijft beperkt tot TCP-gedrag en groottes.
- **Te grote capture.** Beperk tot een korte, herhaalbare actie.

## Controle achteraf

Herhaal de actie na de maatregel, maak een nieuwe capture en vergelijk gemiddelde `smb2.time`, aantal retransmissies en totale duur met de eerste meting.

## Waarschuwingen

> [!LET OP] Een SMB-capture bevat bestands- en mapnamen en soms inhoud. Bewaar en deel de capture alleen binnen het team en verwijder hem na afloop.

---
id: wireshark-scenario-tls-handshake-fout
title: Wireshark-scenario: TLS-handshake faalt (alerts en ontbrekende server hello)
category: netwerken
subcategory: Wireshark-scenario's
description: Een mislukte TLS-verbinding analyseren: Client Hello zonder antwoord, TLS-alert met beschrijving, protocol- of cipher-mismatch, certificaatalerts en de beperking van TLS 1.3.
kind: troubleshooting
platform: Platformonafhankelijk (Wireshark en tshark)
version: Wireshark 3.x en 4.x
difficulty: gevorderd
tech: [Wireshark, TLS, tshark]
tags: [tls, handshake, client hello, server hello, tls alert, handshake failure, unknown ca, certificate expired, protocol version, unrecognized name, sni, tls 1.3, wireshark tls, ssl fout, tls.alert_message, tls.handshake.type]
wp: [B1-K2-W1, B1-K2-W2]
related: [tls-handshake-stappen-uitleg, certificaat-ssl-fouten-diagnosepad, tls-certificaten-openssl, linux-curl-tls-validatie-diagnose, packet-capture-werkwijze-capture-punt-en-profiel, wireshark-tcpdump-filters]
rights: Toestemming voor het vastleggen van verkeer
status: official
errorcodes: [handshake_failure, unknown_ca, certificate_expired, protocol_version, unrecognized_name]
source: RFC 8446 TLS 1.3 (alert-beschrijvingen) | https://www.rfc-editor.org/rfc/rfc8446 | official | niet live gecontroleerd (2026-12)
source: Wireshark display filter referentie TLS | https://www.wireshark.org/docs/dfref/t/tls.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Een client meldt "kan geen veilige verbinding maken". De capture laat zien of de handshake niet start, wordt afgebroken of mislukt door een specifieke reden. Dit scenario toont hoe je dat afleest.

## Wanneer gebruik je dit?

- Applicatie of browser geeft een algemene TLS- of SSL-fout.
- Een verbinding werkt vanaf de ene client en niet vanaf de andere.
- Je vermoedt een firewall of proxy die TLS verstoort.

## Filters

| Doel | Display filter |
| --- | --- |
| Alle Client Hello's | `tls.handshake.type == 1` |
| Alle Server Hello's | `tls.handshake.type == 2` |
| Alle alerts | `tls.alert_message` |
| Een bepaalde servernaam (SNI) | `tls.handshake.extensions_server_name == "www.voorbeeld.nl"` |

## Beslisboom

1. **Client Hello zonder Server Hello en daarna een TCP RST of niets.** De TLS-server of een tussenstation (firewall, TLS-inspectie) beantwoordt de handshake niet. Controleer of TCP wel tot stand kwam (SYN, SYN-ACK, ACK) en kijk of een tussenstation de verbinding verbreekt, zie [firewall-troubleshooting](firewall-troubleshooting-methode-log-test-regelvolgorde).
2. **Server stuurt een alert direct na Client Hello.** Lees `tls.alert_message.desc` in het pakketdetail. Veelvoorkomend:

| Alert | Betekenis |
| --- | --- |
| `handshake_failure (40)` | Client en server vinden geen gemeenschappelijke parameters (versie, cipher, handtekening) |
| `protocol_version (70)` | De server ondersteunt de aangeboden TLS-versie niet |
| `unrecognized_name (112)` | Servernaam (SNI) is op de server niet bekend |
| `internal_error (80)` | Fout in de server; kijk in de serverlog |

3. **Client stuurt een alert na het certificaat van de server.** De client weigert het certificaat. Veelvoorkomend:

| Alert | Betekenis |
| --- | --- |
| `bad_certificate (42)` | Certificaat is ongeldig of beschadigd |
| `certificate_expired (45)` | Certificaat is verlopen |
| `certificate_unknown (46)` | Niet nader gespecificeerde reden |
| `unknown_ca (48)` | Uitgevende CA is niet vertrouwd (onvolledige keten of ontbrekende root) |

4. **Handshake lijkt te slagen maar applicatie faalt.** Dan ligt het niet aan TLS-onderhandeling; zoek in HTTP of applicatie.

## Tshark

Alle alerts uit een capture met bron, bestemming en alertcode (alleen lezen):

```bash safe
tshark -r tls-fout.pcapng -Y tls.alert_message -T fields -e ip.src -e ip.dst -e tls.alert_message.desc
```

## Controle met openssl

Reproduceer het probleem buiten de applicatie om de server te testen:

```bash safe
openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl
```

Zie [TLS-certificaten met openssl](tls-certificaten-openssl) voor de uitvoer en de beoordeling van de keten.

## Beperking bij TLS 1.3

Bij TLS 1.3 zijn het servercertificaat en andere handshake-berichten na de Server Hello versleuteld. In de capture zie je dan niet het certificaat, maar wel de Client Hello, Server Hello, SNI en dat er een alert of een afsluiting volgt. Voor de details gebruik je `openssl s_client` of de logs van de client.

## Veelvoorkomende fouten

- **Alleen naar het certificaat zoeken** terwijl de server direct een `protocol_version`-alert stuurt.
- **De SNI niet controleren.** Zonder of met een verkeerde naam geeft de server soms een ander certificaat of een alert.
- **Capture aan de verkeerde kant van een TLS-inspectiebox.** Voor- en achterkant tonen verschillende certificaten en sessies.
- **Tijd niet gelijk.** Een client met een verkeerde datum ziet geldige certificaten als verlopen of nog niet geldig; zie [NTP-diagnose](ntp-netwerk-tijd-diagnose).

## Controle achteraf

Maak na het herstel een nieuwe capture en controleer dat Server Hello en afsluiting zonder alert voorkomen en dat de applicatie de verbinding opbouwt.

## Waarschuwingen

> [!INFO] Het ontsleutelen van TLS-verkeer met sleutelbestanden hoort bij geavanceerde analyse en kan gevoelige gegevens onthullen. Doe dit alleen op eigen testsystemen en met toestemming.

---
id: wireshark-scenario-arp-storm-broadcast
title: Wireshark-scenario: ARP-storm en broadcastoverlast opsporen
category: netwerken
subcategory: Wireshark-scenario's
description: Een netwerk met veel ARP- of broadcastverkeer analyseren: de verzender vinden, het patroon herkennen (scan, loop, conflict) en de eerstvolgende stap bepalen.
kind: troubleshooting
platform: Platformonafhankelijk (Wireshark, tshark en tcpdump)
version: Wireshark 3.x en 4.x
difficulty: gevorderd
tech: [Wireshark, ARP, tcpdump]
tags: [arp storm, broadcast storm, arp verkeer, arp scan, wireshark arp, broadcast, netwerk traag, switch cpu, loop, arp.opcode, arp.duplicate-address-detected, who has, top talkers, tshark fields, layer 2]
wp: [B1-K2-W1, B1-K2-W2]
related: [arp-incomplete-failed-diagnose, ipv4-duplicate-adres-diagnose, stp-loop-mac-flap-incident, spanning-tree-stp-rstp-uitleg, arp-route-ip-neigh, wireshark-tcpdump-filters, packet-capture-werkwijze-capture-punt-en-profiel]
rights: Capture vraagt verhoogde rechten; toestemming van de netwerkbeheerder
status: practice
errorcodes: []
source: Wireshark display filter referentie ARP | https://www.wireshark.org/docs/dfref/a/arp.html | official | niet live gecontroleerd (2026-12)
source: RFC 826 Address Resolution Protocol | https://www.rfc-editor.org/rfc/rfc826 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een groot aandeel ARP- of broadcastverkeer vertraagt netwerkapparaten en kan een symptoom zijn van een lus, een scanner, een IP-conflict of een verkeerde configuratie. De capture wijst de verzender en het patroon aan.

## Wanneer gebruik je dit?

- Switches of draadloze toegangspunten tonen een hoge CPU of veel broadcasts.
- Het netwerk is traag voor iedereen in een VLAN.
- Clients melden periodiek een IP-conflict.

## Capture

Leg verkeer vast op een poort in het getroffen VLAN. Beperk tot ARP om de capture klein te houden (alleen lezen, vraagt verhoogde rechten):

```bash safe admin
tcpdump -nei eth0 -w arp-storm.pcap arp
```

De optie `-e` toont de MAC-adressen mee, `-n` voorkomt naamopzoeking, `-w` schrijft naar een bestand.

## Analyse in Wireshark

1. Open Statistics > Endpoints > Ethernet en sorteer op pakketten. De grootste verzender is de eerste verdachte.
2. Gebruik het filter `arp.opcode == 1` (requests) en `arp.opcode == 2` (replies) en vergelijk de aantallen. Veel requests zonder replies wijzen op een scan of op een host die zoekt naar een niet bestaand adres.
3. Controleer Statistics > I/O Graph om te zien of de piek constant is of in golven komt.
4. Zoek naar conflicten met het filter `arp.duplicate-address-detected`; Wireshark markeert dat bij twee MAC-adressen voor een IP-adres.

Dezelfde telling vanaf de opdrachtregel uit een bestaande capture (alleen lezen):

```bash safe
tshark -r arp-storm.pcap -Y 'arp.opcode == 1' -T fields -e eth.src | sort | uniq -c | sort -rn | head
```

## Patronen

| Patroon | Waarschijnlijke oorzaak | Vervolgstap |
| --- | --- | --- |
| Een host stuurt requests voor veel opeenvolgende adressen | Scan (beheertool, malware of foutief monitoringproces) | Identificeer de host via MAC en switchpoort |
| Zeer veel requests voor een enkel adres | Applicatie die blijft proberen, of de gateway/doelhost reageert niet | Controleer het doel en de ARP-tabel |
| Dezelfde pakketten komen steeds terug van meerdere MAC's, hoge pakketsnelheid | Switching-lus | Controleer spanning tree, zie [STP-lus en MAC-flapping](stp-loop-mac-flap-incident) |
| Twee MAC-adressen voor een IP | IP-conflict | Zie [duplicaat IP-adres](ipv4-duplicate-adres-diagnose) |
| Requests naar adressen buiten de verwachte reeks | Verkeerd subnetmasker op een client | Controleer de IP-configuratie van de verzender |

## Een MAC-adres naar een poort herleiden

Zoek het MAC-adres in de MAC-adrestabel van de switch (de opdracht verschilt per fabrikant). Sluit daarna het apparaat af of verplaats het naar een quarantaine-VLAN volgens procedure.

## Veelvoorkomende fouten

- **Alle broadcasts als storm zien.** ARP-verkeer in normale hoeveelheden is gewoon; vergelijk met een baseline, zie [baseline-meting](netwerk-baseline-meting-methode).
- **Een poort alleen blokkeren** zonder de oorzaak te vinden; het probleem komt terug.
- **Capture op een toegangspoort van de verzender** en dus de rest van het netwerk niet zien. Gebruik zo nodig een mirror-poort.

## Controle achteraf

Maak na de maatregel opnieuw een capture van enkele minuten en vergelijk het aantal ARP-pakketten per seconde met de situatie ervoor en met de baseline.

## Waarschuwingen

> [!WAARSCHUWING] Haal bij een vermoede lus niet zomaar kabels uit productieswitches. Controleer eerst het patroon en volg het incidentproces; een verkeerde ingreep kan een grotere storing veroorzaken.

---
id: packet-capture-werkwijze-capture-punt-en-profiel
title: Packet capture-werkwijze: capturepunt kiezen, vastleggen en analyseren
category: netwerken
subcategory: Packet capture werkwijze
description: Een vaste werkwijze voor packet captures: de vraag formuleren, het capturepunt kiezen (client, server, SPAN of TAP), vastleggen met filter en rotatie, bewaren en analyseren met een Wireshark-profiel.
kind: procedure
platform: Platformonafhankelijk
version: tcpdump 4.x, Wireshark 3.x en 4.x
difficulty: gevorderd
tech: [Wireshark, tcpdump, SPAN]
tags: [packet capture, pcap, pcapng, capturepunt, span, port mirror, tap, tcpdump, dumpcap, wireshark profiel, configuration profile, capture filter, ring buffer, capinfos, editcap, snaplen, werkwijze, capture bewaren, tijdsynchronisatie]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [wireshark-tcpdump-filters, linux-tcpdump-capture-beperken, linux-ops-packet-capture-request-scope, cisco-local-span-packetcapture, wireshark-oefeningen-dns-dhcp-tcp, wireshark-incidentanalyse-eigen-netwerk]
rights: Verhoogde rechten voor capture; schriftelijke toestemming en afspraken over bewaartermijn
status: practice
errorcodes: []
source: Wireshark User's Guide | https://www.wireshark.org/docs/wsug_html_chunked/ | official | niet live gecontroleerd (2026-12)
source: tcpdump man-page | https://www.tcpdump.org/manpages/tcpdump.1.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Een capture zonder vraag levert een berg data en geen antwoord. Deze werkwijze zorgt dat je op de juiste plek, met het juiste filter en voldoende context vastlegt, en dat je de resultaten kunt herhalen en bewijzen.

## Wanneer gebruik je dit?

Voor elk probleem waarbij logs en eenvoudige tests niet voldoende zijn: vertragingen, mislukte verbindingen, onverklaarbare resets, dubbele pakketten of onbekend verkeer.

## Stap 1: formuleer de vraag

Schrijf de vraag op, bijvoorbeeld: "Komt het verzoek van client 10.20.30.15 aan bij server 10.50.0.20 op poort 443 en wat antwoordt de server?" Bepaal tijdstip, duur en hoe je het probleem kunt uitlokken.

## Stap 2: kies het capturepunt

| Punt | Voordeel | Nadeel |
| --- | --- | --- |
| Op de client | Toont wat de client ziet en verstuurt | Geen zicht op wat onderweg gebeurt |
| Op de server | Toont wat de server bereikt en antwoordt | Geen zicht op het pad ervoor |
| Op beide en vergelijken | Laat zien waar pakketten verdwijnen of veranderen | Tijd moet gelijk lopen |
| SPAN- of mirrorpoort op een switch | Geen aanpassing van het eindapparaat; geschikt voor gedeelde segmenten | Kan pakketten verliezen bij overbelasting; configuratie nodig |
| TAP | Geeft volledig verkeer zonder belasting van de switch | Hardware nodig |

Zorg dat de klokken van de capturepunten via NTP gelijk lopen; zonder gelijke tijd zijn captures niet te vergelijken, zie [NTP-diagnose](ntp-netwerk-tijd-diagnose).

## Stap 3: leg vast met een capturefilter

Een capturefilter beperkt wat wordt bewaard en beperkt privacyrisico en bestandsgrootte. Voor een enkele flow, met een ringbuffer van 10 bestanden van circa 100 MB (de grootte-eenheid van `-C` is miljoen bytes) zodat het schijfgebruik begrensd blijft:

```bash safe admin
tcpdump -ni eth0 -s 0 -C 100 -W 10 -w /var/tmp/capture.pcap 'host 10.50.0.20 and tcp port 443'
```

| Optie | Betekenis |
| --- | --- |
| `-n` | Geen naamopzoeking |
| `-i eth0` | Interface; op Linux kan `any` alle interfaces tonen |
| `-s 0` | Volledige pakketlengte vastleggen |
| `-C 100` | Nieuw bestand na circa 100 miljoen bytes |
| `-W 10` | Maximaal 10 bestanden, daarna overschrijft hij de oudste |
| `-w bestand` | Schrijft naar bestand |

Zie [tcpdump-filters](wireshark-tcpdump-filters) en [capture beperken op Linux](linux-tcpdump-capture-beperken) voor filtervoorbeelden.

## Stap 4: bewaar en documenteer

Noteer bij de capture: wie, wanneer, welk punt, welk filter, welk symptoom werd uitgelokt en op welk tijdstip. Bekijk de samenvatting van een bestand:

```bash safe
capinfos capture.pcap
```

Bereken een hash voor het bewijs, als de capture voor een incident gebruikt wordt:

```bash safe
sha256sum capture.pcap
```

## Stap 5: analyseer met een eigen profiel

In Wireshark maak je via Edit > Configuration Profiles een profiel per probleemsoort, bijvoorbeeld "DNS", "TCP-problemen" of "TLS". Zet daarin:

- kolommen voor tijd sinds het vorige pakket, bron, bestemming en protocolveld (bijvoorbeeld `dns.qry.name`);
- kleurregels voor retransmissies en resets;
- knoppen met veelgebruikte displayfilters.

Begin met Statistics > Conversations en Expert Information voor een overzicht voordat je pakketten gaat lezen.

## Veelvoorkomende fouten

- **Te breed filter of te lang vastleggen.** Grote bestanden zijn onhandelbaar en bevatten onnodig veel privacygevoelig verkeer.
- **Alleen de buitenkant vastleggen.** Een capture aan de verkeerde kant van NAT of TLS-inspectie toont andere adressen.
- **Vergeten dat een SPAN-poort pakketten kan laten vallen.** Een afwezig pakket in een SPAN-capture is geen bewijs dat het niet is verstuurd.
- **Geen tijd synchroniseren.**

## Controle achteraf

Controleer dat de capture de uitgelokte gebeurtenis bevat (zoek het bekende tijdstip of adres) voordat je de meting afsluit. Verwijder of beveilig de capture volgens de afgesproken bewaartermijn.

## Waarschuwingen

> [!WAARSCHUWING] Een capture bevat vaak persoonsgegevens, sessie-informatie en soms wachtwoorden. Leg alleen vast wat nodig is, bewaar de bestanden versleuteld of afgeschermd en verwijder ze na het onderzoek.

---
id: uptime-checks-ontwerpen-icmp-tcp-http-certificaat
title: Uptime-checks ontwerpen: ICMP, TCP, HTTP-inhoud, certificaat en heartbeat
category: netwerken
subcategory: Monitoring concepten
description: Betrouwbare beschikbaarheidscontroles opzetten: welk checktype bij welke dienst past, hoe je valse alarmen beperkt met herhaalpogingen en hoe je certificaatverloop en heartbeats bewaakt.
kind: concept
platform: Platformonafhankelijk
version: Vendor-neutraal; voorbeelden met curl en openssl
difficulty: gemiddeld
tech: [Monitoring, curl, OpenSSL]
tags: [uptime check, beschikbaarheid, health check, icmp check, tcp check, http check, inhoud controle, certificaat verloop, heartbeat, dead man's switch, blackbox monitoring, valse alarmen, retries, nagios exit codes, synthetic monitoring, monitoring]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [netwerkmonitoring-zabbix-prtg-pingsweep, monitoring-alerts-ontwerpen-ruis, alertdrempels-baseline-hysterese-bepalen, prometheus-node-exporter-eerste-inrichting, tls-certificaatverlenging-levenscyclus, curl-timing-write-out-diagnose]
rights: Geen verhoogde rechten voor de voorbeeldcommando's
status: practice
errorcodes: []
source: OpenSSL documentatie x509 | https://docs.openssl.org/master/man1/openssl-x509/ | official | niet live gecontroleerd (2026-12)
source: Nagios Plugins richtlijnen (exitcodes 0 tot 3) | https://nagios-plugins.org/doc/guidelines.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Een ping die slaagt, zegt niet dat een webapplicatie werkt. Een goede uptime-check meet wat de gebruiker merkt en alarmeert zonder ruis. Dit artikel geeft de keuze van checktypen en de randvoorwaarden voor betrouwbare alarmen.

## Wanneer gebruik je dit?

- Je richt monitoring in voor een nieuwe dienst.
- Er komen te veel valse alarmen of juist te laat meldingen.
- Je wilt certificaten en geplande taken bewaken.

## Checktypen

| Type | Wat het bewijst | Beperking |
| --- | --- | --- |
| ICMP (ping) | Host is bereikbaar op netwerkniveau | Zegt niets over de dienst; ICMP kan zijn geblokkeerd |
| TCP-poort | Er luistert iets op de poort | De applicatie kan toch kapot zijn |
| HTTP(S)-status | Webserver antwoordt met een verwachte statuscode | Een foutpagina kan ook `200` zijn |
| HTTP met inhoud | Pagina bevat een verwachte tekst | Moet worden bijgehouden bij wijzigingen |
| DNS | Naam wordt opgelost naar het verwachte adres | |
| Certificaat | Aantal dagen tot verloop | Alleen de gepresenteerde keten |
| Heartbeat | Een geplande taak meldt zich binnen een venster; uitblijven geeft alarm | Taak moet de melding sturen |

## Voorbeelden

Een HTTP-check met time-out; een fout geeft een afwijkende exitcode (`-f` laat curl bij een HTTP-fout mislukken):

```bash safe
curl -fsS -m 10 -o /dev/null -w '%{http_code} %{time_total}s\n' https://www.voorbeeld.nl/health
```

Het aantal dagen tot verloop van een certificaat. `-checkend` neemt seconden en geeft een afwijkende exitcode als het certificaat binnen die tijd verloopt (hier 14 dagen):

```bash safe
echo | openssl s_client -connect www.voorbeeld.nl:443 -servername www.voorbeeld.nl 2>/dev/null | openssl x509 -noout -enddate -checkend 1209600
```

Nagios-achtige checkprogramma's gebruiken exitcodes 0 (OK), 1 (WARNING), 2 (CRITICAL) en 3 (UNKNOWN). Dezelfde conventie is handig in eigen scripts.

## Ontwerpregels

1. **Meet vanuit het perspectief van de gebruiker.** Kies bij een webapplicatie minstens een HTTP-check op een pagina die de database aanraakt, niet alleen de startpagina.
2. **Gebruik herhaalpogingen.** Alarmeer pas na bijvoorbeeld drie opeenvolgende mislukte controles, zodat een enkele packet-loss geen alarm geeft. Wijk niet te ver af: bij lange herhaalreeksen duurt het te lang voor je het weet.
3. **Kies de intervallen bewust.** Een interval van een minuut met drie pogingen betekent een detectietijd van enkele minuten.
4. **Onderscheid kritiek van waarschuwing.** Certificaat dat over 30 dagen verloopt is een waarschuwing, over 7 dagen kritiek.
5. **Controleer de controleur.** Laat een tweede systeem of een externe locatie bewaken dat de monitoring zelf nog draait.
6. **Onderhoudsvensters.** Plan stilte voor geplande werkzaamheden, zodat alarmen niet worden genegeerd.
7. **Heartbeat voor back-ups en taken.** Laat de back-uptaak na succes een URL aanroepen; blijft die aanroep uit, dan alarmeert het systeem.

## Veelvoorkomende fouten

- **Alleen ICMP als beschikbaarheid.** Een webserver kan down zijn terwijl de host antwoordt.
- **Controle op de interne naam terwijl gebruikers de externe naam gebruiken.** Meet langs hetzelfde pad als de gebruiker.
- **Te strakke drempels** waardoor het alarm steeds afgaat en wordt genegeerd; zie [alertdrempels met hysterese](alertdrempels-baseline-hysterese-bepalen).
- **Check die de inloggegevens van een persoon gebruikt.** Gebruik een dedicated servicerekening met minimale rechten.

## Controle achteraf

Veroorzaak bij de oplevering bewust een storing (bijvoorbeeld de dienst stoppen in een testomgeving) en controleer dat het alarm de juiste ontvanger bereikt binnen de verwachte tijd.

## Waarschuwingen

> [!TIP] Leg per check vast wie het alarm ontvangt en wat de eerste actie is. Een alarm zonder actie veroorzaakt alleen ruis.

---
id: prometheus-node-exporter-eerste-inrichting
title: Prometheus en node_exporter: eerste inrichting en controle van scrape-doelen
category: netwerken
subcategory: Monitoring concepten
description: Een eerste Prometheus-opstelling begrijpen en controleren: node_exporter-metrics ophalen, een scrapeconfiguratie schrijven, de configuratie valideren met promtool en doelen controleren met de up-metric.
kind: procedure
platform: Linux
version: Prometheus 2.x/3.x en node_exporter 1.x; controleer actuele versie
difficulty: gemiddeld
tech: [Prometheus, node_exporter, PromQL]
tags: [prometheus, node_exporter, scrape, scrape_configs, promtool, promql, up metric, metrics endpoint, poort 9090, poort 9100, monitoring, time series, blackbox exporter, targets, alertmanager, exporter]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [grafana-dashboard-prometheus-datasource-eerste-inrichting, uptime-checks-ontwerpen-icmp-tcp-http-certificaat, netwerkmonitoring-zabbix-prtg-pingsweep, monitoring-alerts-ontwerpen-ruis, alertdrempels-baseline-hysterese-bepalen]
rights: Beheerrechten op de monitoringserver; poort 9100 op de doelhosts moet voor de Prometheus-server bereikbaar zijn
status: official
errorcodes: []
source: Prometheus documentatie | https://prometheus.io/docs/introduction/overview/ | official | niet live gecontroleerd (2026-12)
source: Prometheus node_exporter | https://prometheus.io/docs/guides/node-exporter/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Prometheus haalt zelf met vaste interval metrics op ("scrapen") bij doelen die ze via HTTP publiceren. De node_exporter publiceert statistieken over een Linux-host (CPU, geheugen, schijf, netwerk). Dit artikel toont de kern van een eerste opstelling en de controles.

## Wanneer gebruik je dit?

Je wilt hostmetrics en netwerkdiensten van een kleine omgeving verzamelen en bevragen, zonder een agent die zelf pusht.

## Bouwstenen

| Onderdeel | Taak | Standaardpoort |
| --- | --- | --- |
| Prometheus-server | Scrapet, bewaart en bevraagt metrics | 9090 |
| node_exporter | Publiceert hostmetrics op `/metrics` | 9100 |
| blackbox_exporter | Voert probes uit (HTTP, TCP, ICMP, DNS) namens Prometheus | 9115 |
| Alertmanager | Verstuurt en groepeert meldingen | 9093 |

## Stap 1: controleer de exporter

Vanaf de Prometheus-server (of een andere host) moet het metrics-endpoint antwoorden:

```bash safe
curl -s http://10.0.0.21:9100/metrics | head -n 5
```

```text output
# HELP go_gc_duration_seconds A summary of the pause duration of garbage collection cycles.
# TYPE go_gc_duration_seconds summary
```

Een time-out wijst op een firewall of een exporter die niet draait; zie [firewall-troubleshooting](firewall-troubleshooting-methode-log-test-regelvolgorde).

## Stap 2: schrijf de scrapeconfiguratie

Een minimaal `prometheus.yml`:

```yaml change
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'node'
    static_configs:
      - targets: ['10.0.0.21:9100', '10.0.0.22:9100']
```

## Stap 3: valideer en laad de configuratie

Controleer de syntaxis met promtool voor je de server herlaadt:

```bash safe
promtool check config /etc/prometheus/prometheus.yml
```

Prometheus herlaadt de configuratie bij een `SIGHUP`, of via de HTTP-interface als de server met `--web.enable-lifecycle` is gestart:

```bash change admin
curl -X POST http://localhost:9090/-/reload
```

## Stap 4: controleer de doelen

Open de pagina Status > Targets in de webinterface of vraag de metric `up` op in de querybalk of via de API:

```bash safe
curl -s 'http://localhost:9090/api/v1/query?query=up'
```

De waarde `1` betekent dat de laatste scrape slaagde en `0` dat hij mislukte. Een lijst van doelen die nu niet antwoorden:

```text
up == 0
```

Een voorbeeld van een query voor het CPU-gebruik per host over de laatste 5 minuten:

```text
100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)
```

## Veelvoorkomende fouten

- **Doel staat op DOWN.** Controleer netwerk en firewall naar poort 9100 en of de exporter draait. De fout in de Targets-pagina noemt de reden (bijvoorbeeld `connection refused` of `context deadline exceeded`).
- **Verkeerde inspringing in YAML.** Gebruik `promtool check config` voor je herlaadt.
- **Metrics zonder beveiliging blootstellen.** De exporter heeft standaard geen aanmelding; beperk de toegang met firewallregels.
- **Dezelfde doelen dubbel scrapen** onder meerdere jobs, wat dubbele reeksen geeft.

## Controle achteraf

Alle doelen tonen `up == 1`, de query voor CPU geeft waarden en de interval is zichtbaar als punten in de grafiek. Bewaar de configuratie in versiebeheer.

## Waarschuwingen

> [!LET OP] Controleer versie en opties van Prometheus en node_exporter in de actuele documentatie; standaardwaarden en vlaggen verschillen per release.

---
id: grafana-dashboard-prometheus-datasource-eerste-inrichting
title: Grafana koppelen aan Prometheus: data source, dashboard en eerste controle
category: netwerken
subcategory: Monitoring concepten
description: Een eerste Grafana-installatie koppelen aan Prometheus: gezondheid controleren, data source toevoegen, een panel met een PromQL-query maken, een bestaand dashboard importeren en veelvoorkomende fouten oplossen.
kind: procedure
platform: Platformonafhankelijk (webinterface)
version: Grafana 10.x en nieuwer; menu-namen kunnen per versie verschillen
difficulty: beginner
tech: [Grafana, Prometheus]
tags: [grafana, dashboard, data source, prometheus, panel, promql, dashboard importeren, node exporter full, poort 3000, visualisatie, monitoring dashboard, save and test, grafana api health, alerting]
wp: [B1-K2-W1, B1-K2-W2]
related: [prometheus-node-exporter-eerste-inrichting, uptime-checks-ontwerpen-icmp-tcp-http-certificaat, monitoring-alerts-ontwerpen-ruis, netwerkmonitoring-zabbix-prtg-pingsweep]
rights: Beheerrechten in Grafana en netwerktoegang van Grafana naar Prometheus
status: practice
errorcodes: []
source: Grafana documentatie | https://grafana.com/docs/grafana/latest/ | official | niet live gecontroleerd (2026-12)
source: Grafana Prometheus data source | https://grafana.com/docs/grafana/latest/datasources/prometheus/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Grafana toont gegevens uit databronnen als grafieken en dashboards. Samen met Prometheus (zie [Prometheus en node_exporter](prometheus-node-exporter-eerste-inrichting)) geeft het inzicht in beschikbaarheid, belasting en trends.

## Wanneer gebruik je dit?

Je hebt een werkende Prometheus en wilt de gegevens visualiseren voor beheer en incidentanalyse.

## Stap 1: controleer dat Grafana draait

Standaard luistert Grafana op poort 3000. De gezondheids-API antwoordt zonder aanmelding:

```bash safe
curl -s http://localhost:3000/api/health
```

Verwachte uitvoer (de velden kunnen per versie verschillen):

```text output
{
  "database": "ok",
  "version": "10.x.x"
}
```

> [!WAARSCHUWING] Verander bij de eerste aanmelding het standaardbeheerwachtwoord onmiddellijk en gebruik daarna persoonlijke accounts of een centrale aanmelding.

## Stap 2: data source toevoegen

1. Ga in de webinterface naar het menu Connections, kies Data sources en Add data source.
2. Kies Prometheus.
3. Vul bij Prometheus server URL het adres in, bijvoorbeeld `http://10.0.0.5:9090`.
4. Kies onderaan Save & test. Een groene melding bevestigt dat de query-API bereikbaar is.

Draait Grafana in een container, dan wijst `localhost` naar de container zelf. Gebruik het adres van de host of de servicenaam van het netwerk.

## Stap 3: een eerste panel maken

1. Maak een nieuw dashboard en voeg een visualisatie toe.
2. Kies de Prometheus-data source.
3. Voer een query in, bijvoorbeeld de beschikbaarheid van doelen:

```text
up
```

4. Geef het panel een titel en een eenheid (bijvoorbeeld procent of seconden) en sla het dashboard op.

## Stap 4: een bestaand dashboard importeren

Via Dashboards > New > Import kun je een dashboard laden met een ID of JSON. Een veelgebruikt communitydashboard voor node_exporter is "Node Exporter Full".

> [!VERIFIEER] Controleer het actuele ID en de compatibiliteit van community-dashboards op grafana.com voordat je importeert, en kies bij het importeren de juiste Prometheus-data source.

## Veelvoorkomende fouten

- **Save & test geeft een netwerkfout.** Grafana bereikt het opgegeven adres niet; controleer URL, poort en firewall tussen beide.
- **Panel toont "No data".** De query levert niets op voor het gekozen tijdbereik, of de labelnamen komen niet overeen met het dashboard (bijvoorbeeld `job` of `instance`).
- **Dashboard met oude metricnamen.** Een dashboard dat voor een andere exporter-versie is gemaakt kan niet-bestaande metrics gebruiken.
- **Alles in een enkel dashboard.** Verdeel per doel (netwerk, servers, applicaties) zodat het overzichtelijk blijft.

## Controle achteraf

Alle panels tonen gegevens over het recente tijdbereik en de tijdzone van het dashboard klopt met die van de gebruikers. Exporteer het dashboard als JSON en bewaar het in versiebeheer.

## Waarschuwingen

> [!LET OP] Menu-namen en opties in Grafana verschillen per versie. Controleer de stappen in de documentatie van de gebruikte versie.

---
id: librenms-snmp-eerste-inrichting-discovery
title: LibreNMS eerste inrichting: SNMP voorbereiden, apparaten toevoegen en discovery controleren
category: netwerken
subcategory: Monitoring concepten
description: De voorbereiding voor een SNMP-gebaseerde netwerkmonitor zoals LibreNMS: SNMP op apparaten testen met snmpget (v2c en v3), een apparaat toevoegen en de eerste discovery en polling beoordelen.
kind: procedure
platform: Platformonafhankelijk
version: Net-SNMP; LibreNMS-menu's kunnen per versie verschillen
difficulty: gemiddeld
tech: [SNMP, LibreNMS, Net-SNMP]
tags: [librenms, snmp, discovery, polling, snmpget, snmpwalk, sysname, sysdescr, sysuptime, community, snmpv3, authpriv, netwerkmonitoring, apparaat toevoegen, nms, monitoring]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [snmp-concept, snmp-traps-informs-diagnose, snmp-interface-counters-verkeer-berekenen, cisco-snmpv3-polling-configureren, netwerkmonitoring-zabbix-prtg-pingsweep, uptime-checks-ontwerpen-icmp-tcp-http-certificaat]
rights: Leesrechten (SNMP read-only) op de apparaten; beheerrechten in de monitoringomgeving
status: practice
errorcodes: [Timeout, No Response from host]
source: LibreNMS documentatie | https://docs.librenms.org/ | official | niet live gecontroleerd (2026-12)
source: Net-SNMP snmpget man-page | https://www.net-snmp.org/docs/man/snmpget.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkbeheertools als LibreNMS ontdekken apparaten via SNMP en vragen daarna periodiek interfaceverkeer, status en foutentellers op. Het grootste deel van de problemen bij de eerste inrichting zit in SNMP-toegang, niet in de tool. Test daarom eerst handmatig.

## Wanneer gebruik je dit?

- Je voegt de eerste switches, routers, firewalls of access points toe aan een monitoringsysteem.
- Een apparaat blijft na toevoegen "down" of "geen SNMP-antwoord".

## Stap 1: SNMP op het apparaat voorbereiden

Schakel SNMP op het apparaat in met een alleen-lezen toegang, beperk de bronadressen tot de monitoringserver en gebruik bij voorkeur SNMPv3. Zie voor Cisco [SNMPv3-polling](cisco-snmpv3-polling-configureren).

> [!LET OP] SNMPv1 en v2c sturen de community-string als leesbare tekst. Gebruik ze alleen in een afgeschermd beheernetwerk en gebruik nooit de standaardcommunity `public`.

## Stap 2: test handmatig vanaf de monitoringserver

De naam, omschrijving en uptime zijn standaardwaarden uit de MIB-II-systeemgroep (OID's `1.3.6.1.2.1.1.5.0`, `1.3.6.1.2.1.1.1.0` en `1.3.6.1.2.1.1.3.0`).

SNMPv2c:

```bash safe
snmpget -v2c -c geheimecommunity 10.0.0.2 1.3.6.1.2.1.1.5.0
```

SNMPv3 met authenticatie en versleuteling. De wachtwoorden zijn hier voorbeeldwaarden; zet echte wachtwoorden niet in de opdrachtregel van een gedeelde server:

```bash safe
snmpget -v3 -l authPriv -u monitor -a SHA -A 'authwachtwoord' -x AES -X 'privwachtwoord' 10.0.0.2 1.3.6.1.2.1.1.1.0
```

```text output
SNMPv2-MIB::sysName.0 = STRING: sw-core-01
```

| Optie | Betekenis |
| --- | --- |
| `-v2c` / `-v3` | SNMP-versie |
| `-c` | Community (v1 en v2c) |
| `-l authPriv` | Beveiligingsniveau: authenticatie en privacy |
| `-u` | SNMPv3-gebruikersnaam |
| `-a`, `-A` | Authenticatieprotocol en wachtwoord |
| `-x`, `-X` | Privacyprotocol en wachtwoord |

Werkt dit niet, dan zal LibreNMS het ook niet doen. Een `Timeout: No Response from host` wijst op een firewall (UDP 161), een verkeerd adres, een verkeerde community of een toegangslijst (ACL) op het apparaat.

## Stap 3: het apparaat toevoegen

Voeg het apparaat toe via de webinterface van LibreNMS (Devices > Add Device) met hostnaam of IP, versie en gegevens. Controleer na het toevoegen of het apparaat de status "up" krijgt en of de interfaces verschijnen.

> [!VERIFIEER] LibreNMS heeft ook een opdrachtregeltool voor beheer (`lnms`); de exacte opdrachten voor toevoegen, discovery en polling verschillen per versie. Raadpleeg de actuele documentatie voordat je ze gebruikt.

## Stap 4: beoordeel discovery en polling

- Controleer of de juiste apparaatnaam, het model en de OS-herkenning getoond worden.
- Controleer of interfaces zijn gevonden en of verkeer in en uit zichtbaar wordt. Voor de betekenis van counters zie [interfaceverkeer berekenen uit SNMP](snmp-interface-counters-verkeer-berekenen).
- Controleer of de polling elke 5 minuten (de standaard in veel installaties) nieuwe gegevenspunten toevoegt.

## Veelvoorkomende fouten

- **Apparaat toegevoegd als alleen ICMP.** Zonder SNMP krijg je geen interfaces en sensoren.
- **Community met speciale tekens verkeerd ingevoerd** of tussen aanhalingstekens vergeten op de opdrachtregel.
- **Alle interfaces monitoren.** Beperk alarmen tot uplinks en kritieke poorten, anders ontstaat ruis; zie [alarmen ontwerpen](monitoring-alerts-ontwerpen-ruis).
- **Verkeerde tijdzone of klok** op het apparaat, waardoor grafieken verschoven lijken.

## Controle achteraf

Het apparaat staat op "up", de interfacegrafieken vullen zich en de resultaten van `snmpget` komen overeen met wat de tool toont.

## Waarschuwingen

> [!WAARSCHUWING] Laat een monitoringserver nooit met schrijftoegang (read-write community) over SNMP communiceren. Gebruik uitsluitend alleen-lezen toegang.

---
id: latency-jitter-packet-loss-normen-meten-interpreteren
title: Latency, jitter en packet loss meten en interpreteren (met richtwaarden)
category: netwerken
subcategory: Metingen en normen
description: Latency, jitter en pakketverlies meten met ping, mtr, pathping en iperf3 in UDP-modus, en de uitkomst beoordelen aan de hand van gangbare richtwaarden voor spraak, video en bestandsverkeer.
kind: reference
platform: Platformonafhankelijk (Linux en Windows)
version: ping, mtr 0.9x, iperf3 3.x
difficulty: gemiddeld
tech: [ping, mtr, iperf3]
tags: [latency, jitter, packet loss, pakketverlies, rtt, mtr, pathping, iperf3 udp, mdev, voip kwaliteit, richtwaarden, g.114, netwerkkwaliteit, meting, round trip time, ping statistieken]
wp: [B1-K2-W1, B1-K2-W2]
related: [packet-loss-hop-voor-hop-pathping-mtr, iperf3-doorvoersnelheid-meten, ping-tracert-pathping-traceroute, trage-netwerkverbinding-diagnosepad, netwerk-baseline-meting-methode, tcp-window-bandwidth-delay-product]
rights: Geen verhoogde rechten voor ping en mtr; iperf3 vraagt een server aan de andere kant
status: practice
errorcodes: []
source: ITU-T G.114 One-way transmission time | https://www.itu.int/rec/T-REC-G.114 | official | niet live gecontroleerd (2026-12)
source: iperf3 documentatie | https://iperf.fr/iperf-doc.php | official | niet live gecontroleerd (2026-12)
---

## Doel

Een "trage verbinding" is pas bespreekbaar als je weet hoeveel vertraging, hoeveel variatie in die vertraging en hoeveel verlies er is. Dit artikel toont hoe je die drie waarden meet en hoe je ze beoordeelt.

## Wanneer gebruik je dit?

- Spraak of video via het netwerk is hakkelig.
- Je moet bewijs leveren aan een provider of intern team.
- Je wilt een nulmeting vastleggen, zie [baseline-meting](netwerk-baseline-meting-methode).

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Latency (RTT) | Tijd heen en terug voor een pakket, in milliseconden |
| Jitter | Variatie in de aankomsttijd van opeenvolgende pakketten |
| Packet loss | Percentage verstuurde pakketten dat niet aankomt |
| Doorvoer | Hoeveel gegevens per seconde kunnen worden overgedragen; ander begrip dan latency |

## Commando's

Een reeks pings met samenvatting. Op Linux toont de laatste regel minimum, gemiddelde, maximum en `mdev` (standaarddeviatie, een indicatie van jitter):

```bash safe
ping -c 100 10.50.0.20
```

```text output
100 packets transmitted, 100 received, 0% packet loss, time 99132ms
rtt min/avg/max/mdev = 0.412/0.538/2.104/0.171 ms
```

Windows:

```cmd safe
ping -n 100 10.50.0.20
```

Hop voor hop, met rapportage na 100 cycli (`-r` rapport, `-w` brede uitvoer, `-c` aantal):

```bash safe
mtr -rwc 100 10.50.0.20
```

Windows-equivalent (`-n` zonder naamopzoeking, `-q` aantal opvragen per hop):

```cmd safe
pathping -n -q 100 10.50.0.20
```

Jitter en verlies in UDP-modus met iperf3. Op de bestemming draait `iperf3 -s`; de client verstuurt 10 Mbit/s gedurende 30 seconden en rapporteert jitter en verloren datagrammen:

```bash safe
iperf3 -c 10.50.0.20 -u -b 10M -t 30
```

## Richtwaarden

Voor spraak (VoIP) worden in de praktijk vaak de volgende grenzen gehanteerd. Ze zijn richtlijnen, geen wet.

| Meting | Richtwaarde voor spraak | Opmerking |
| --- | --- | --- |
| Eenrichtingsvertraging | tot ongeveer 150 ms | ITU-T G.114 noemt dit als doel voor de meeste toepassingen |
| Jitter | tot ongeveer 30 ms | Jitterbuffers van toestellen vangen een deel op |
| Pakketverlies | onder ongeveer 1 procent | Hoger wordt hoorbaar |

Bestandsoverdracht en webverkeer met TCP zijn gevoelig voor verlies en hoge latency: bij verlies halveert TCP zijn snelheid, zie [TCP-retransmissies](tcp-retransmissies-diagnose) en [bandwidth-delay product](tcp-window-bandwidth-delay-product).

> [!VERIFIEER] Controleer de grenzen die voor jouw toepassing gelden in de documentatie van de leverancier van de spraak- of videodienst, voordat je ze als contractuele norm gebruikt.

## Interpretatie

1. **Latency hoog en constant:** afstand of een omweg (routering); een lange route bij een VPN of satelliet.
2. **Latency schommelt:** congestie, wachtrijen of een overbelaste draadloze verbinding.
3. **Verlies vanaf een bepaalde hop in `mtr` dat doorloopt tot het eind:** probleem bij of na die hop. Verlies op een tussenliggende hop dat niet doorloopt, is vaak alleen een router die ICMP laag prioriteert; zie [packet loss hop voor hop](packet-loss-hop-voor-hop-pathping-mtr).
4. **Alleen verlies in UDP-test bij hoge snelheid:** doorvoerlimiet of verzadigde link.

## Veelvoorkomende fouten

- **Te korte meting.** Tien pings bewijzen niets; meet minstens honderd en op meerdere tijdstippen.
- **Een enkele meting vergelijken met een norm.** Kijk naar gemiddelde en het slechtste geval.
- **Wifi in de meting vergeten.** Een meting via draadloos geeft andere waarden dan via kabel.
- **Verlies op de bestemming zelf over het hoofd zien.** Een host kan ICMP beperken en daardoor verlies tonen terwijl de dienst prima werkt.

## Controle achteraf

Herhaal de meting na een aanpassing op hetzelfde tijdstip en over hetzelfde pad en leg de waarden naast de vorige in het ticket.

## Waarschuwingen

> [!LET OP] Een iperf3-test belast de verbinding. Doe dat niet tijdens kritieke uren op een productiekoppeling zonder overleg.

---
id: netwerk-baseline-meting-methode
title: Netwerkbaseline vastleggen: wat meten, wanneer en hoe vergelijken
category: netwerken
subcategory: Metingen en normen
description: Een werkwijze om een nulmeting van het netwerk te maken: de juiste meetpunten, tijdstippen, aantallen en percentielen, een eenvoudig meetscript en het vergelijken na een wijziging of storing.
kind: procedure
platform: Platformonafhankelijk (Linux-shell)
version: ping, dig en iperf3
difficulty: gemiddeld
tech: [Bash, ping, dig, iperf3]
tags: [baseline, nulmeting, netwerkbaseline, referentiemeting, percentiel, p95, meetscript, latency baseline, dns baseline, doorvoer, normale waarden, trend, vergelijken, capaciteit, meetpunten]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [latency-jitter-packet-loss-normen-meten-interpreteren, iperf3-doorvoersnelheid-meten, alertdrempels-baseline-hysterese-bepalen, change-verificatie-na-netwerkwijziging-checklist, trage-netwerkverbinding-diagnosepad, snmp-interface-counters-verkeer-berekenen]
rights: Geen verhoogde rechten voor de voorbeelden
status: practice
errorcodes: []
source: Eigen werkwijze; geen externe bron | https://iperf.fr/iperf-doc.php | general | niet live gecontroleerd (2026-12)
---

## Doel

Zonder nulmeting weet je bij een klacht niet of 18 ms naar de gateway normaal is of een verslechtering. Een baseline beschrijft hoe het netwerk zich gedraagt als alles werkt. Je gebruikt hem bij storingen, wijzigingen en voor alarmdrempels.

## Wanneer gebruik je dit?

- Voor een geplande netwerkwijziging (nieuwe switch, nieuwe firewall, andere provider).
- Bij oplevering van een nieuw netwerk of een nieuwe locatie.
- Periodiek om trends in belasting en kwaliteit te zien.

## Wat meet je?

| Onderdeel | Meting | Hulpmiddel |
| --- | --- | --- |
| Bereikbaarheid en latency | RTT naar gateway, DNS-server, een centrale server, internetdoel | `ping` |
| Verlies | Percentage verloren pings | `ping`, `mtr` |
| Naamresolutie | Opzoektijd van interne en externe naam | `dig` |
| Doorvoer | Snelheid tussen twee vaste punten | `iperf3` |
| Belasting | Verkeer en fouten per uplink | SNMP-counters van de switches |
| Draadloos | Signaalsterkte, kanaalbezetting op vaste plekken | Surveytool of controller |

## Hoe vaak en wanneer

Meet op meerdere dagen en tijdstippen: ochtend, middag, piektijd en een rustig tijdstip. Eén dag is een momentopname; een volledige werkweek geeft een bruikbare indruk. Leg percentielen vast in plaats van alleen het gemiddelde: P50 (mediaan) en P95 laten zien wat een gewone gebruiker en het slechtste normale geval ervaren.

## Een eenvoudig meetscript

Dit script meet per doel het gemiddelde en maximum van 20 pings en de DNS-opzoektijd, en schrijft een regel per meting naar een bestand. Het maakt het bestand `baseline.csv` aan.

```bash change
#!/bin/bash
# Gebruik: ./baseline.sh  (plan het met cron, bijvoorbeeld elk uur)
TARGETS="10.20.30.1 10.0.0.53 10.50.0.20"
DNSNAME="www.voorbeeld.nl"
OUT=baseline.csv
for t in $TARGETS; do
  rtt=$(ping -c 20 -q "$t" | awk -F'/' '/^rtt/ {print $5 "," $6}')
  loss=$(ping -c 20 -q "$t" | grep -o '[0-9.]*% packet loss')
  echo "$(date -Iseconds),$t,${rtt:-onbekend},${loss:-onbekend}" >> "$OUT"
done
dnsms=$(dig "$DNSNAME" +stats | awk '/Query time/ {print $4}')
echo "$(date -Iseconds),dns:$DNSNAME,${dnsms:-onbekend}" >> "$OUT"
```

De kolommen voor ping zijn: tijdstip, doel, gemiddelde RTT, maximale RTT en verlies (de awk-velden komen uit de `rtt min/avg/max/mdev`-regel van Linux-ping).

## Doorvoer meten

Tussen twee vaste punten, in een rustig tijdstip en een piektijdstip (op de bestemming draait `iperf3 -s`):

```bash safe
iperf3 -c 10.50.0.20 -t 20
```

Zie [iperf3](iperf3-doorvoersnelheid-meten) voor de interpretatie.

## Beoordelen

1. Bepaal per doel de mediaan en P95 van de RTT en het gemiddelde verlies over de meetperiode.
2. Leg vast welke piekuren en welke dagen afwijken en waarom (back-ups, updates).
3. Noteer de normale belasting van uplinks als percentage van de capaciteit.
4. Gebruik de waarden om alarmgrenzen te kiezen, zie [alertdrempels en hysterese](alertdrempels-baseline-hysterese-bepalen).

## Veelvoorkomende fouten

- **Een baseline meten tijdens een storing.** Controleer eerst dat het netwerk gezond is.
- **Alleen het gemiddelde noteren.** Een gemiddelde verbergt pieken die gebruikers wel voelen.
- **Meetpunten wijzigen.** Gebruik na een wijziging dezelfde bronnen, doelen en tijdstippen.
- **De baseline niet bewaren.** Zet bestand en datum in de netwerkdocumentatie.

## Controle achteraf

Controleer dat het script op de afgesproken tijden draait, het bestand groeit en de waarden plausibel zijn. Herhaal na een grote wijziging en vergelijk.

## Waarschuwingen

> [!TIP] Bewaar de baseline samen met de configuratie van het netwerk op dat moment (firmwareversies, uplinks, bandbreedte van de provider), zodat je later weet onder welke omstandigheden hij is gemaakt.

---
id: change-verificatie-na-netwerkwijziging-checklist
title: Verificatie na een netwerkwijziging: checklist per laag met terugdraaicriterium
category: netwerken
subcategory: Change en incident
description: Een herbruikbare checklist om na een netwerkwijziging te bewijzen dat alles werkt: link, VLAN, routering, DNS, DHCP, diensten, monitoring en gebruikerstest, met een duidelijk go/no-go en terugdraaimoment.
kind: template
platform: Platformonafhankelijk
version: Vendor-neutraal
difficulty: gemiddeld
tech: [Netwerk, Change management]
tags: [change verificatie, netwerkwijziging, checklist, post-change, rollback, terugdraaien, go no-go, change window, validatie, onderhoudsvenster, netwerk change, test na wijziging, nulmeting vergelijken]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [itil-change-enablement-standaard-normaal-nood, netwerk-baseline-meting-methode, segmentatietest-vlan-naar-vlan-matrix, netwerkdocumentatie-bij-incident-snapshot, firewall-troubleshooting-methode-log-test-regelvolgorde, vrrp-failover-testprocedure]
rights: Toestemming voor het wijzigingsvenster; toegang tot de betrokken apparaten
status: practice
errorcodes: []
source: Algemene ITIL-praktijk voor changebeheer | https://www.axelos.com/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Veel storingen na een wijziging ontstaan doordat alleen "het werkt bij mij" is getest. Met een vaste checklist, een voorafgaande momentopname en een vooraf afgesproken terugdraaicriterium voorkom je dat een halve storing een ochtend lang blijft liggen.

## Wanneer gebruik je dit?

Bij elke wijziging aan switches, routers, firewalls, VLAN's, routering, DNS, DHCP, uplinks of draadloos netwerk, en bij een provider- of firmwarewissel.

## Voor de wijziging

1. **Momentopname maken.** Bewaar configuraties en de huidige status: routetabel, ARP/neighbor-tabel, interfacestatus en foutentellers. Zie [netwerkdocumentatie bij een incident](netwerkdocumentatie-bij-incident-snapshot) voor een snapshot-aanpak.
2. **Baseline erbij.** Heb de meest recente meting paraat, zie [baseline-meting](netwerk-baseline-meting-methode).
3. **Terugdraaiplan en criterium.** Schrijf op wat de terugdraaiactie is, hoelang die duurt en wanneer je hem uitvoert (bijvoorbeeld: als na 30 minuten testen een kritieke test nog mislukt).
4. **Testscript.** Bepaal vooraf welke tests je uitvoert en vanaf welke plekken.

## Na de wijziging: checklist

| Laag | Controle | Voorbeeldopdracht |
| --- | --- | --- |
| Fysiek | Links up, geen oplopende foutentellers | `ip -s link` op Linux; switchstatus per interface |
| VLAN en switching | Juiste VLAN's op trunks, geen MAC-flapping, geen STP-wijziging | Switchlogs en STP-status |
| Adressering | Gateway bereikbaar, juiste adres via DHCP | `ipconfig /all`, `ip -br addr` |
| Routering | Verwachte routes aanwezig, geen asymmetrie | `ip route`, `route print`, `tracert` |
| DNS | Interne en externe namen worden opgelost | `Resolve-DnsName`, `dig` |
| Diensten | Belangrijke poorten bereikbaar vanaf relevante segmenten | `Test-NetConnection`, `nc -vz` |
| Beveiliging | Verboden verkeer is nog steeds geblokkeerd | segmentatietest, zie [matrix](segmentatietest-vlan-naar-vlan-matrix) |
| Monitoring | Alle apparaten en checks zijn groen, geen nieuwe alarmen | Monitoringsysteem |
| Prestaties | Latency en doorvoer binnen de baseline | `ping`, `iperf3` |
| Gebruikers | Een of twee echte gebruikers testen hun dagelijkse werk | Telefonisch of ter plaatse |

Voorbeelden voor een snelle toetsing vanaf een client in het gewijzigde segment:

```powershell safe
Get-NetIPConfiguration
Test-NetConnection -ComputerName 10.0.0.1
Resolve-DnsName -Name www.voorbeeld.nl
Test-NetConnection -ComputerName fs01.voorbeeld.local -Port 445
```

## Go of no-go

- **Go:** alle kritieke tests slagen en de meting ligt binnen de baseline. Leg het resultaat vast in de wijziging.
- **No-go:** een kritieke test mislukt en de oorzaak is binnen de afgesproken tijd niet duidelijk. Voer het terugdraaiplan uit en bevestig met dezelfde tests dat de oude situatie terug is.

## Veelvoorkomende fouten

- **Alleen testen vanaf het beheersegment.**
- **Geen momentopname vooraf**, waardoor niemand weet wat "normaal" was.
- **Terugdraaien zonder criterium**: te vroeg (paniek) of te laat (uren schade).
- **Een wijziging afsluiten zonder bewijs.** Bewaar de uitkomst van de tests bij de wijziging.

## Controle achteraf

Controleer de monitoring en de servicedesk-meldingen na een dag en na een week. Werk de netwerkdocumentatie bij met de nieuwe situatie.

## Waarschuwingen

> [!WAARSCHUWING] Sla configuraties op en test het herstel voor de wijziging. Een terugdraaiplan dat nooit is geprobeerd, is geen plan.

---
id: netwerkdocumentatie-bij-incident-snapshot
title: Netwerkdocumentatie bij een incident: wat je nodig hebt en een snapshot van de toestand
category: netwerken
subcategory: Change en incident
description: Welke documentatie bij een netwerkincident direct beschikbaar moet zijn en hoe je met enkele opdrachten een momentopname van adressen, routes en buren vastlegt voor het incidentdossier.
kind: procedure
platform: Linux en Windows
version: iproute2 en Windows-cmdlets
difficulty: gemiddeld
tech: [Bash, PowerShell, Documentatie]
tags: [netwerkdocumentatie, incident, snapshot, momentopname, topologie, ip-plan, vlan lijst, inventaris, ip route, arp, neighbor, ipconfig, route print, incidentdossier, tijdlijn, provider circuit id, bewijs vastleggen]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [incident-timeline-sjabloon, netwerkdocumentatie-kabelplan, cisco-netwerkdocumentatie-sjabloon, change-verificatie-na-netwerkwijziging-checklist, itil-major-incident-management-proces, post-incident-review-blameless-sjabloon]
rights: Geen verhoogde rechten voor de leesopdrachten
status: practice
errorcodes: []
source: ip(8) iproute2 man-page | https://man7.org/linux/man-pages/man8/ip.8.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een storing zoeken mensen vaak naar het IP-plan, het schema of de contactgegevens van de provider. Daarnaast verandert de toestand van het netwerk terwijl je werkt; een vroege momentopname bewijst later wat er was. Dit artikel geeft een lijst van wat paraat moet zijn en een manier om de toestand vast te leggen.

## Wanneer gebruik je dit?

Aan het begin van een netwerkincident, en als voorbereiding op incidenten (documentatie-oefening).

## Documentatie die paraat moet zijn

| Onderdeel | Inhoud | Bewaarlocatie |
| --- | --- | --- |
| Topologie | Schema van locaties, switches, routers, firewalls, uplinks | Ook offline of buiten het getroffen netwerk |
| IP-plan en VLAN-lijst | Subnetten, gateways, DHCP-scopes, VLAN-nummers en doel | Idem |
| Inventaris | Apparaten, model, firmwareversie, beheeradres | Idem |
| Configuratieback-ups | Laatste configuratie per apparaat | Beveiligde opslag |
| Afhankelijkheden | Welke diensten van welk netwerkonderdeel afhangen (DNS, DHCP, AD) | Servicecatalogus |
| Contacten | Provider (inclusief circuit-ID en supportnummer), leveranciers, interne escalatie | Offline beschikbaar |
| Recente wijzigingen | Lijst van wijzigingen van de laatste dagen | Changesysteem |

> [!LET OP] Bewaar minstens een kopie van de kerndocumentatie op een plek die ook bereikbaar is als het netwerk uitvalt, bijvoorbeeld op de laptop van de beheerder of afgedrukt.

## Snapshot van een Linux-host

Alleen lezen. Schrijf de uitvoer naar een bestand met een tijdstip in de naam:

```bash change
mkdir -p /var/tmp/snapshot && cd /var/tmp/snapshot
{ date -Iseconds; ip -br addr; ip route; ip neigh; ss -s; resolvectl status; } > snapshot-$(date +%Y%m%d-%H%M%S).txt 2>&1
```

De opdrachten tonen adressen, routes, buren (de ARP- en ND-tabel), socketstatistieken en DNS-instellingen. Het bestand wordt als nieuw bestand aangemaakt, er wordt niets op het systeem gewijzigd. `resolvectl` bestaat alleen op systemen met systemd-resolved.

## Snapshot van een Windows-client

```powershell change
$f = "C:\Temp\snapshot-$(Get-Date -Format yyyyMMdd-HHmmss).txt"
New-Item -ItemType Directory -Path C:\Temp -Force | Out-Null
Get-Date | Out-File $f
ipconfig /all | Out-File $f -Append
route print | Out-File $f -Append
arp -a | Out-File $f -Append
Get-DnsClientServerAddress | Out-File $f -Append
```

## Wat je in de tijdlijn noteert

- Wanneer ontstond het probleem en wie meldde het eerst?
- Welke segmenten of locaties zijn getroffen en welke niet?
- Welke wijzigingen waren er kort voor de storing?
- Welke tests zijn uitgevoerd en wat was het resultaat? Gebruik het [tijdlijnsjabloon](incident-timeline-sjabloon).

## Veelvoorkomende fouten

- **Documentatie alleen op het getroffen netwerk bewaren.**
- **Verouderde schema's gebruiken** zonder dat te vermelden. Controleer de datum en de bron.
- **Geen momentopname** voordat je iets verandert; na de wijziging is de oorspronkelijke toestand weg.
- **Gevoelige gegevens in het ticket plakken.** Snapshots bevatten adressen en soms namen; houd ze in het afgeschermde dossier.

## Controle achteraf

Vergelijk na het herstel de snapshot met de actuele toestand en werk afwijkingen in de documentatie bij. Neem verbeteringen op in de nabespreking, zie [blameless review](post-incident-review-blameless-sjabloon).

## Waarschuwingen

> [!TIP] Oefen het vinden en gebruiken van de documentatie voor een echt incident. Vaak blijkt tijdens de oefening dat gegevens ontbreken of verouderd zijn.

---
id: nfs-verbinding-testen-showmount-rpcinfo-poorten
title: NFS-verbinding testen: poorten, showmount, rpcinfo en mountfouten
category: netwerken
subcategory: SMB NFS en bestandsdiensten
description: Een NFS-server vanaf de client beoordelen op bereikbaarheid en export: poort 2049 en de RPC-poorten, showmount en rpcinfo, mountopties controleren en de gebruikelijke mountfouten verklaren.
kind: procedure
platform: Linux
version: nfs-utils; NFSv3 en NFSv4
difficulty: gemiddeld
tech: [NFS, Linux, RPC]
tags: [nfs, showmount, rpcinfo, poort 2049, portmapper, poort 111, mountd, nfsv4, nfsv3, exportfs, mount.nfs, access denied by server, nfsstat, nfs firewall, nfs test, nfs export, nfs mount fout]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-nfs-server-client, linux-nfs-mount-stale-file-handle, firewall-troubleshooting-methode-log-test-regelvolgorde, smb-verbinding-testen-smbclient-poort-445, poorten-veelgebruikt, esxi-datastores-vmfs-nfs]
rights: Root of sudo voor mounten; leesopdrachten vragen geen verhoogde rechten
status: practice
errorcodes: [access denied by server while mounting, Connection timed out, No route to host]
source: nfs(5) man-page | https://man7.org/linux/man-pages/man5/nfs.5.html | official | niet live gecontroleerd (2026-12)
source: rpcinfo man-page | https://man7.org/linux/man-pages/man8/rpcinfo.8.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Een NFS-mount mislukt of hangt. De oorzaak kan in het netwerk, in de firewall, in de export op de server of in de mountopties liggen. Dit artikel gaat stap voor stap van laag naar hoog.

## Wanneer gebruik je dit?

- `mount` geeft een foutmelding of blijft hangen.
- Een nieuwe share of een firewallwijziging moet worden gevalideerd.
- Een client in een ander VLAN kan de share niet bereiken.

## Poorten

| Versie | Benodigde poorten |
| --- | --- |
| NFSv4 | Meestal alleen TCP 2049 |
| NFSv3 | TCP/UDP 2049 voor NFS, 111 voor de portmapper en extra poorten voor mountd, statd en lockd, die vaak dynamisch zijn |

Voor NFSv3 achter een firewall moeten de aanvullende poorten worden vastgezet of de firewall moet RPC begrijpen. NFSv4 is daarom eenvoudiger te filteren.

## Stappen

**1. Poort 2049 bereikbaar?**

```bash safe
nc -vz -w 3 nfs01.voorbeeld.local 2049
```

**2. RPC-diensten tonen (NFSv3 en portmapper).** Antwoordt dit niet, dan blokkeert iets poort 111 of draait de portmapper niet:

```bash safe
rpcinfo -p nfs01.voorbeeld.local
```

**3. Exports tonen.** Dit gebruikt de mountd-dienst en werkt dus voor NFSv3; een server die alleen NFSv4 aanbiedt kan hierop niet antwoorden:

```bash safe
showmount -e nfs01.voorbeeld.local
```

```text output
Export list for nfs01.voorbeeld.local:
/export/data 10.20.30.0/24
```

**4. Exports op de server zelf controleren** (op de server, met rechten):

```bash safe admin
exportfs -v
```

**5. Proefmount, in een tijdelijke map.** Dit wijzigt de client door een mount toe te voegen:

```bash change admin
mkdir -p /mnt/test
mount -t nfs -o vers=4.2 nfs01.voorbeeld.local:/export/data /mnt/test
```

**6. Gebruikte opties controleren:**

```bash safe
nfsstat -m
findmnt -t nfs,nfs4
```

**7. Opruimen:**

```bash change admin
umount /mnt/test
```

## Foutmeldingen

| Melding | Waarschijnlijke oorzaak |
| --- | --- |
| `access denied by server while mounting` | Het IP van de client mag niet volgens de export, of de export bestaat niet |
| `Connection timed out` | Firewall of server onbereikbaar |
| `No route to host` | Route of host-firewall die verkeer actief afwijst |
| `mount.nfs: Stale file handle` | Export of bestandssysteem is op de server gewijzigd; zie [stale file handle](linux-nfs-mount-stale-file-handle) |
| Mount hangt lang | Server niet bereikbaar; een harde mount blijft wachten |

## Veelvoorkomende fouten

- **Alleen showmount gebruiken bij een NFSv4-server.** Dat kan mislukken terwijl NFSv4 werkt; test 2049 en probeer de mount.
- **Export op de server wijzigen zonder opnieuw te exporteren**, waardoor de wijziging niet actief is.
- **Mismatch in versies.** Forceer met `vers=` om te zien welke versie de server accepteert.
- **Rechten van gebruikers (UID/GID)** komen niet overeen tussen client en server; bestanden lijken dan van een ander.

## Controle achteraf

Maak in de gemounte map een testbestand, lees het terug en verwijder het. Bevestig dat de mountopties in `nfsstat -m` overeenkomen met het ontwerp.

## Waarschuwingen

> [!WAARSCHUWING] Exporteer een share niet naar `*` of heel internet. Beperk exports tot de benodigde netwerken of hosts en gebruik bij voorkeur NFSv4 met sterke authenticatie als dat beschikbaar is.
