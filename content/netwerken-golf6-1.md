---
id: netwerk-reverse-dns-ptr-mail-troubleshooting
title: Reverse DNS en PTR-records bij mailproblemen oplossen
category: netwerken
subcategory: DNS
description: Diagnose en herstel van ontbrekende of niet-overeenkomende PTR-records en FCrDNS bij uitgaande e-mailaflevering.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DNS, SMTP, TCP/IP]
tags: [reverse dns, rdns, ptr, fcrdns, in-addr.arpa, ip6.arpa, mailserver, smtp, spamfilter, bounce, dig, nslookup]
wp: [B1-K2-W2, P2-K2-W1]
related: [dns-resolving-proces, nslookup-dig, netwerk-caa-spf-dmarc-dns-records-verificatie, ping-tracert-pathping-traceroute]
status: practice
errorcodes: []
source: IETF RFC-standaarden en netwerkbeheerdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met deze troubleshooting-gids onderzoek en herstel je ontbrekende of foutieve Reverse DNS (`PTR`)-records wanneer uitgaande e-mail wordt geweigerd of als spam wordt gemarkeerd door ontvangende mailservers.

## Werking van PTR en FCrDNS

Bij normale (forward) DNS vertaal je een hostnaam via een `A`- of `AAAA`-record naar een IP-adres. Reverse DNS doet het omgekeerde via een `PTR`-record in de speciale zones `in-addr.arpa` (IPv4, met omgekeerde octetten) of `ip6.arpa` (IPv6, met omgekeerde nibbles). Voor het IPv4-adres `203.0.113.25` zoekt een resolver bijvoorbeeld naar `25.113.0.203.in-addr.arpa`.

Ontvangende SMTP-servers voeren bijna altijd **Forward-Confirmed Reverse DNS (`FCrDNS`)** uit:

1. De server vraagt het `PTR`-record op van het verbindende bron-IP (`203.0.113.25` geeft `mail.voorbeeld.example`).
2. De server vraagt daarna het `A`- of `AAAA`-record van die hostnaam op (`mail.voorbeeld.example` geeft `203.0.113.25`).
3. Beide adressen moeten exact overeenkomen, en bij voorkeur ook matchen met de `HELO`/`EHLO`-naam van de verzendende mailserver.

| Symptoom of SMTP-melding | Waarschijnlijke oorzaak | Oplossing |
| --- | --- | --- |
| `550 5.7.1 Client host rejected: cannot find your hostname` | Geen `PTR`-record aanwezig voor het uitgaande IP-adres | `PTR`-record laten instellen bij de ISP of IP-beheerder |
| `450 4.7.25 Client host rejected: reverse hostname does not match` | `PTR` verwijst naar een naam zonder passend `A`/`AAAA`-record | Forward-record aanmaken of `PTR` laten aanpassen voor geldige FCrDNS |
| Mail belandt in spam met generieke PTR (`25-113-0-203.static.isp.example`) | Standaard ISP-hostnaam in plaats van eigen mail-FQDN | Eigen `PTR` zoals `mail.voorbeeld.example` aanvragen bij de ISP |
| IPv4 werkt, maar mail naar grote providers faalt over IPv6 | Uitgaand IPv6-adres heeft geen `ip6.arpa` `PTR`-record | IPv6 `PTR` instellen of uitgaande SMTP tijdelijk beperken tot IPv4 |

## Diagnose- en herstelcommando's

Controleer eerst vanaf een Linux-beheerstation de volledige FCrDNS-keten met `dig`.

```bash safe
# 1. Vraag het PTR-record op voor het uitgaande IP-adres
dig -x 203.0.113.25 +short

# 2. Controleer of de gevonden hostnaam terugverwijst naar exact hetzelfde IP
dig A mail.voorbeeld.example +short

# 3. Inspecteer delegatie en autoritatieve nameservers van de reverse-zone
dig +trace -x 203.0.113.25
```

Op Windows voer je dezelfde controles uit met PowerShell.

```powershell safe
Resolve-DnsName -Name 203.0.113.25 -Type PTR
Resolve-DnsName -Name mail.voorbeeld.example -Type A
```

Komt de SMTP-banner (`EHLO`/`HELO`) op een Linux-mailserver met Postfix niet overeen met het gecorrigeerde `PTR`-record, pas dan de hostnaamconfiguratie aan.

```bash change
sudo postconf -e "myhostname = mail.voorbeeld.example"
sudo postfix check
sudo systemctl reload postfix
```

## Voorbeeld

Onderstaande uitvoer toont een geslaagde FCrDNS-controle voor een mailserver op `203.0.113.25` met bijpassende SMTP-banner.

```text output
$ dig -x 203.0.113.25 +short
mail.voorbeeld.example.

$ dig A mail.voorbeeld.example +short
203.0.113.25

$ nc -w 5 203.0.113.25 25
220 mail.voorbeeld.example ESMTP Postfix
```

## Veelvoorkomende fouten

- **PTR in de eigen forward-zone plaatsen:** Een `PTR`-record hoort in de reverse-zone (`in-addr.arpa` of `ip6.arpa`) die vrijwel altijd door de internetprovider of hostingpartij wordt beheerd, niet in de gewone domeinzone van `voorbeeld.example`.
- **Meerdere PTR-records op één IP:** Voor een mailserver mag een IP-adres slechts één eenduidig `PTR`-record hebben; meerdere records veroorzaken onvoorspelbare FCrDNS-controles.
- **Verkeerde NAT-uitgang:** De mailserver verzendt via een ander publiek gateway-IP dan het IP waarop de `PTR` is ingesteld (bijvoorbeeld bij SNAT op een firewall).
- **Vergeten IPv6-configuratie:** Zodra een mailserver een `AAAA`-route naar buiten gebruikt, weigeren grote ontvangende providers mail zonder geldige IPv6-`PTR`.

## Controle achteraf

- Controleer via een externe resolver (zoals `dig @1.1.1.1 -x 203.0.113.25`) of de wijziging wereldwijd zichtbaar is na afloop van de oude TTL.
- Bevestig dat de volledige keten sluit: `203.0.113.25` -> `mail.voorbeeld.example` -> `203.0.113.25` -> SMTP-banner `220 mail.voorbeeld.example`.
- Verstuur een testmail naar een extern testadres en controleer in de `Received`-headers of FCrDNS zonder waarschuwing wordt geaccepteerd.
---
id: netwerk-caa-spf-dmarc-dns-records-verificatie
title: CAA-, SPF- en DMARC-records in DNS controleren en verifiëren
category: netwerken
subcategory: DNS
description: Stapsgewijze verificatie van CAA-, SPF-, DKIM- en DMARC-records om domeinmisbruik en foutieve TLS-certificaten te voorkomen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DNS, E-mailbeveiliging, TLS]
tags: [caa, spf, dmarc, dkim, dns, txt-record, certificaat, mailbeveiliging, spoofing, phishing, dig, resolve-dnsname]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [dns-resolving-proces, nslookup-dig, netwerk-reverse-dns-ptr-mail-troubleshooting]
status: practice
errorcodes: []
source: IETF RFC-standaarden en netwerkbeheerdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met deze procedure controleer je of een domein correct is beveiligd met `CAA`-, `SPF`-, `DKIM`- en `DMARC`-records in DNS, zodat alleen geautoriseerde certificaatautoriteiten TLS-certificaten mogen uitgeven en ongeautoriseerde afzenders worden geweerd.

## Overzicht van de beveiligingsrecords

Beveiligingsrecords in DNS werken samen om domeinidentiteit te beschermen. `CAA` (RFC 8659) beperkt welke Certificate Authority (`CA`) certificaten voor het domein mag uitgeven. `SPF` (RFC 7208), `DKIM` (RFC 6376) en `DMARC` (RFC 7489) beveiligen uitgaande e-mail tegen spoofing en phishing.

| Record | DNS-naam | Belangrijke velden | Functie |
| --- | --- | --- | --- |
| `CAA` | `voorbeeld.example` | `0 issue`, `0 issuewild`, `0 iodef` | Bepaalt welke CA's reguliere en wildcard-certificaten mogen uitgeven |
| `SPF` (`TXT`) | `voorbeeld.example` | `v=spf1`, `ip4:`, `include:`, `~all` of `-all` | Somt op welke IP-adressen en maildiensten namens het domein mogen verzenden |
| `DKIM` (`TXT`) | `s1._domainkey.voorbeeld.example` | `v=DKIM1; k=rsa; p=...` | Publiceert de publieke sleutel waarmee ontvangers de mailhandtekening controleren |
| `DMARC` (`TXT`) | `_dmarc.voorbeeld.example` | `v=DMARC1; p=...; rua=...; adkim=r; aspf=r` | Koppelt `SPF`/`DKIM`-alignment aan beleid (`none`, `quarantine`, `reject`) en rapportage |

Houd bij `SPF` rekening met de harde RFC-limiet van maximaal **10 DNS-lookups** voor mechanismen zoals `include`, `a`, `mx`, `ptr` en `redirect`. Overschrijding veroorzaakt een `PermError`, waardoor `SPF`-validatie direct mislukt. Voer `DMARC` altijd gefaseerd in: start met `p=none` en rapportage (`rua`), controleer alle legitieme verzendbronnen en schakel pas daarna door naar `p=quarantine` en `p=reject`.

## Verificatie- en configuratiecommando's

Controleer alle vier de records vanaf Linux met `dig`.

```bash safe
# CAA-record controleren
dig CAA voorbeeld.example +short

# SPF-record controleren (filter op v=spf1)
dig TXT voorbeeld.example +short

# DMARC-record controleren
dig TXT _dmarc.voorbeeld.example +short

# DKIM-record controleren voor selector s1
dig TXT s1._domainkey.voorbeeld.example +short
```

Voer dezelfde verificatie uit op Windows met PowerShell.

```powershell safe
Resolve-DnsName -Name voorbeeld.example -Type CAA
Resolve-DnsName -Name voorbeeld.example -Type TXT
Resolve-DnsName -Name _dmarc.voorbeeld.example -Type TXT
Resolve-DnsName -Name s1._domainkey.voorbeeld.example -Type TXT
```

Wil je in een Windows DNS-testomgeving een nieuw `DMARC`-record toevoegen op een autoritatieve DNS-server, gebruik dan `Add-DnsServerResourceRecord`.

```powershell change
Add-DnsServerResourceRecord -ZoneName "voorbeeld.example" -Name "_dmarc" `
  -Txt -DescriptiveText "v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@voorbeeld.example; adkim=s; aspf=r" `
  -TimeToLive 01:00:00
```

## Voorbeeld

Onderstaande uitvoer laat een consistente DNS-configuratie zien voor het fictieve domein `voorbeeld.example`.

```text output
$ dig CAA voorbeeld.example +short
0 issue "letsencrypt.org"
0 issuewild ";"
0 iodef "mailto:security@voorbeeld.example"

$ dig TXT voorbeeld.example +short
"v=spf1 ip4:203.0.113.25 include:_spf.mailprovider.example -all"

$ dig TXT _dmarc.voorbeeld.example +short
"v=DMARC1; p=reject; rua=mailto:dmarc@voorbeeld.example; adkim=r; aspf=r"
```

In dit voorbeeld staat `0 issuewild ";"` geen wildcard-certificaten toe, mag alleen `letsencrypt.org` certificaten uitgeven en blokkeert `DMARC` met `p=reject` niet-geauthenticeerde e-mail.

## Veelvoorkomende fouten

- **Twee aparte SPF-records publiceren:** Een domein mag maar één `TXT`-record hebben dat met `v=spf1` begint. Twee losse records leveren een `SPF PermError` op; voeg mechanismen samen in één record.
- **Te veel nested `include`-verwijzingen:** Externe marketing- en ticketingsystemen bevatten vaak zelf weer `include`-records, waardoor je ongemerkt boven de limiet van 10 DNS-lookups uitkomt.
- **Verkeerde DKIM-selector testen:** Een `DKIM`-record staat niet op het hoofddomein, maar op `selector._domainkey.domein`. Controleer de juiste selectornaam (`s=` in de `DKIM-Signature`-header).
- **Direct `p=reject` inschakelen zonder analyse:** Legitieme factuur- of nieuwsbriefdiensten die nog niet via `SPF` of `DKIM` zijn uitgelijnd worden dan direct geweigerd.

## Controle achteraf

- Bevraag de autoritatieve nameserver rechtstreeks (bijvoorbeeld `dig @ns1.voorbeeld.example TXT _dmarc.voorbeeld.example`) om cache-effecten uit te sluiten.
- Tel het totaal aantal DNS-lookups in de `SPF`-keten (inclusief geneste `include`-records) en controleer of dit onder de 10 blijft.
- Stuur een testmail naar een extern adres en verifieer in de `Authentication-Results`-header dat `spf=pass`, `dkim=pass` en `dmarc=pass` verschijnen.
---
id: netwerk-port-knocking-single-packet-auth-concept
title: Port Knocking en Single Packet Authorization (SPA) als toegangsbeveiliging
category: netwerken
subcategory: Beheer en beveiliging
description: Conceptuele uitleg en vergelijking van Port Knocking en Single Packet Authorization (SPA) om beheerpoorten verborgen te houden.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Firewall, Linux, Beveiliging]
tags: [port knocking, single packet authorization, spa, fwknop, knockd, firewall, ssh, replay attack, portscan, netwerkbeveiliging]
wp: [B1-K2-W1, P2-K2-W1]
related: [wireshark-tcpdump-filters, netwerk-out-of-band-management-console-ipmi-ilo-idrac, netwerk-caa-spf-dmarc-dns-records-verificatie]
status: practice
errorcodes: []
source: IETF RFC-standaarden en netwerkbeheerdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit artikel legt uit hoe **Port Knocking** en **Single Packet Authorization (`SPA`)** werken om gevoelige beheerpoorten (zoals SSH op poort 22) standaard verborgen te houden achter een `default-drop`-firewall, en wanneer je beter voor `SPA` of een VPN kiest.

## Werkingsprincipe en vergelijking

Een beheerpoort die publiek openstaat wordt continu gescand op bekende kwetsbaarheden (zero-days) en brute-force-aanvallen. Zowel Port Knocking als `SPA` verbergen de dienst door standaard al het inkomende verkeer te negeren (`DROP`). Een aparte daemon luistert passief mee op de netwerkinterface (via `libpcap`) en voegt pas een tijdelijke firewallregel toe nadat een geldige autorisatie is herkend.

- **Port Knocking:** De client stuurt een geheime reeks pakketten naar gesloten poorten (bijvoorbeeld TCP SYN naar `7000`, `8000` en `9000`). Een daemon zoals `knockd` herkent de volgorde en opent bijvoorbeeld 30 seconden lang poort `22/tcp` voor dat ene bron-IP.
- **Single Packet Authorization (`SPA`):** De client stuurt één enkel versleuteld en geauthenticeerd UDP-pakket (meestal naar poort `62201`, bijvoorbeeld met `fwknop`). De payload bevat een tijdstempel, willekeurige nonce, bron-IP en gewenste poort, beveiligd met symmetrische encryptie (`AES`) en `HMAC` (of GnuPG).

| Eigenschap | Port Knocking | Single Packet Authorization (SPA) | VPN / Bastion (WireGuard, IPsec) |
| --- | --- | --- | --- |
| Aantal autorisatiepakketten | Meerdere (vaste poortreeks) | Eén versleuteld pakket | Volledige tunnel-handshake |
| Gevoelig voor replay-aanvallen | Ja, vaste reeks is af te luisteren | Nee, door nonce en tijdstempel | Nee, sessiesleutels per verbinding |
| Gevoelig voor packet reordering | Ja, volgorde kan wisselen over WAN | Nee, past in één UDP-pakket | Nee |
| Cryptografische authenticatie | Geen (tenzij complexe varianten) | Sterk (`AES` + `HMAC` of GPG) | Sterk (certificaten/sleutels + MFA) |
| Typisch gebruik | Eenvoudige extra ruisfilter (verouderd) | Extra laag vóór SSH of VPN-gateway | Primaire beheertoegang in productie |

## Inspectie- en testcommando's

Controleer op de server eerst passief welke firewallregels actief zijn en of er `SPA`-verkeer binnenkomt op UDP-poort `62201`.

```bash safe
# Huidige nftables-regels bekijken zonder iets te wijzigen
sudo nft list ruleset

# Passief controleren of versleutelde SPA-pakketten binnenkomen
sudo tcpdump -ni eth0 udp port 62201 -c 5
```

Controleer vanaf een Windows-beheerstation of poort `22` standaard niet bereikbaar is voordat er een `SPA`-pakket is verstuurd.

```powershell safe
Test-NetConnection -ComputerName 203.0.113.10 -Port 22
```

Verstuur vanaf een geautoriseerde Linux-client een `SPA`-pakket met `fwknop` om SSH tijdelijk te openen op de doelserver (dit triggert een tijdelijke firewallwijziging op `203.0.113.10`).

```bash change
fwknop -A tcp/22 -a 198.51.100.40 -D 203.0.113.10
```

## Voorbeeld

Onderstaande logregels van `fwknopd` op de server laten zien hoe één geldig `SPA`-pakket poort `22/tcp` tijdelijk opent voor `198.51.100.40` en na 30 seconden automatisch weer sluit.

```text output
Dec 06 14:12:04 bastion01 fwknopd[1142]: (stanza #1) SPA Packet from IP: 198.51.100.40 received with access source match
Dec 06 14:12:04 bastion01 fwknopd[1142]: Added access rule to FWKNOP_INPUT for 198.51.100.40 -> 0.0.0.0/0 tcp/22, expires at 1796566354
Dec 06 14:12:08 bastion01 sshd[4821]: Accepted publickey for beheerder from 198.51.100.40 port 51422 ssh2
Dec 06 14:12:34 bastion01 fwknopd[1142]: Removed rule 1 from FWKNOP_INPUT with expire time of 1796566354
```

De bestaande SSH-sessie blijft actief via de stateful firewallregel (`ct state established,related accept`), terwijl nieuwe verbindingen vanaf andere adressen direct worden gedropt.

## Veelvoorkomende fouten

- **Port Knocking gebruiken als vervanging voor authenticatie:** Het verbergen van poorten is een extra verdedigingslaag (`defense in depth`), nooit een vervanging voor sterke SSH-sleutels, MFA en tijdige updates.
- **Verkeerde bron-IP achter NAT:** Als een client achter bedrijfs-NAT zit, wijkt het lokale IP af van het publieke IP dat de server ziet. Gebruik bij `fwknop` daarom het juiste externe IP of de optie `-R`.
- **Klokverschil tussen client en server:** Bij `SPA` met tijdstempelcontrole worden pakketten geweigerd als NTP niet gesynchroniseerd loopt.
- **Geen vervaltijd instellen:** Blijft de dynamische firewallregel openstaan zonder timeout, dan vervalt het hele voordeel van tijdelijke poortopening.

## Controle achteraf

- Controleer vanaf een ander extern IP-adres of poort `22` als `filtered` wordt gerapporteerd terwijl een geautoriseerde sessie loopt.
- Verifieer na afloop van de timeout (bijvoorbeeld 30 seconden) met `sudo nft list ruleset` dat de tijdelijke regel automatisch is verwijderd.
- Controleer in de daemon-logs dat een opnieuw afgespeeld (replayed) `SPA`-pakket door de server wordt geweigerd.
---
id: netwerk-out-of-band-management-console-ipmi-ilo-idrac
title: Out-of-Band Management via seriële console, IPMI, iLO en iDRAC
category: netwerken
subcategory: Beheer en beveiliging
description: Referentie voor veilig inrichten en gebruiken van Out-of-Band Management (OOBM) met BMC-interfaces zoals IPMI, HPE iLO, Dell iDRAC en seriële consoles.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Serverbeheer, OOBM, Hardware]
tags: [out-of-band, oobm, ipmi, ilo, idrac, bmc, serial console, management vlan, redfish, kvm, jump host, beheerpoort]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [netwerk-port-knocking-single-packet-auth-concept, ping-tracert-pathping-traceroute, wireshark-tcpdump-filters]
status: practice
errorcodes: []
source: IETF RFC-standaarden en netwerkbeheerdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Deze referentie beschrijft hoe **Out-of-Band Management (`OOBM`)** werkt, welke protocollen en hardware-interfaces beschikbaar zijn en hoe je een OOBM-netwerk veilig inricht voor noodherstel van servers en netwerkapparatuur.

## In-Band versus Out-of-Band en OOBM-technieken

Bij **In-Band Management** beheer je systemen via het reguliere productienetwerk en het draaiende besturingssysteem (zoals SSH, RDP of HTTPS). Zodra een verkeerde firewallregel, kernel-panic of switch-storing het netwerk platlegt, verlies je de toegang.

**Out-of-Band Management (`OOBM`)** gebruikt een gescheiden beheerpad — bij voorkeur een fysiek gescheiden management-switch en apart Management VLAN — gekoppeld aan een zelfstandige **Baseboard Management Controller (`BMC`)** op de server of aan een seriële consolepoort op netwerkapparatuur. Omdat de BMC op standby-voeding draait, kun je zelfs een uitgeschakelde server opstarten, BIOS/UEFI openen of een ISO-image aankoppelen (`Virtual Media`).

| Techniek / Interface | Protocol en poort | Belangrijkste mogelijkheden | Aandachtspunten voor beveiliging |
| --- | --- | --- | --- |
| `IPMI 2.0` (`RMCP+`) | UDP `623` | Power-beheer, sensoren (`SDR`), event log (`SEL`), Serial-over-LAN (`SOL`) | Ouder protocol met bekende zwaktes; alleen op geïsoleerd OOBM-VLAN of uitschakelen |
| `Redfish API` | HTTPS `443` (`REST`/`JSON`) | Moderne opvolger van IPMI voor automatisering, inventaris en power-beheer | Gebruik geldige TLS-certificaten en rolgebaseerde accounts (`RBAC`) |
| `HPE iLO` / `Dell iDRAC` / `Lenovo XClarity` | HTTPS `443`, SSH `22` | Web-KVM (HTML5), Virtual Media, firmware-updates, hardware-alerting | Standaardwachtwoord direct wijzigen, firmware patchen, AD/LDAP + MFA via jump host |
| Seriële console (`RS-232` / `RJ45`) | Seriële lijn (`9600`/`115200` baud, `8N1`) via Console Server (SSH) | Directe toegang tot bootloader en CLI van switches, routers en firewalls | Fysieke toegang tot console server beperken, sessies centraal loggen |

## Beheer- en diagnosecommando's

Vraag vanaf een geautoriseerde Linux jump host veilig de stroomstatus en hardwaresensoren van een BMC op zonder het wachtwoord in de commandoregel te plaatsen (`-a` vraagt interactief om het wachtwoord).

```bash safe
# Voedingsstatus en BMC-informatie uitlezen
ipmitool -I lanplus -H 10.250.10.21 -U oob-admin -a chassis status

# Temperatuur- en ventilatorsensoren inspecteren
ipmitool -I lanplus -H 10.250.10.21 -U oob-admin -a sdr type Temperature
```

Op Windows kun je de moderne `Redfish API` van iLO of iDRAC rechtstreeks uitlezen met PowerShell.

```powershell safe
$cred = Get-Credential
Invoke-RestMethod -Uri "https://10.250.10.21/redfish/v1/Systems" -Credential $cred
```

Reageert het besturingssysteem van een vastgelopen server niet meer op een nette shutdown, voer dan via de BMC een gecontroleerde herstart uit.

```bash change
ipmitool -I lanplus -H 10.250.10.21 -U oob-admin -a chassis power cycle
```

## Voorbeeld

Onderstaande uitvoer toont de diagnose-output van `ipmitool` voor server `srv-db01` op het geïsoleerde OOBM-adres `10.250.10.21`.

```text output
$ ipmitool -I lanplus -H 10.250.10.21 -U oob-admin -a chassis status
Password:
System Power         : on
Power Overload       : false
Power Interlock      : inactive
Main Power Fault     : false
Power Control Fault  : false
Power Restore Policy : previous
Last Power Event     : command

$ ipmitool -I lanplus -H 10.250.10.21 -U oob-admin -a sdr type Temperature
Inlet Temp       | 04h | ok  |  7.1 | 23 degrees C
CPU1 Temp        | 0Eh | ok  |  3.1 | 48 degrees C
Exhaust Temp     | 01h | ok  |  7.1 | 34 degrees C
```

## Veelvoorkomende fouten

- **BMC blootstellen aan productie-LAN of internet:** Een kwetsbaarheid in iLO/iDRAC of IPMI geeft aanvallers volledige controle onder het besturingssysteem. Plaats OOBM altijd in een gescheiden VLAN met toegang uitsluitend vanaf een geharde jump host.
- **Shared LOM gebruiken zonder redundantie:** Wanneer de BMC een netwerkpoort deelt met het productienetwerk, valt OOBM alsnog weg bij een storing op die switchpoort. Gebruik de dedicated management-NIC.
- **Standaardwachtwoorden en verouderde firmware laten staan:** Fabriekswachtwoorden op labels en oude BMC-firmware zijn veelgebruikte aanvalsvectoren.
- **Verkeerde seriële parameters:** Onleesbare tekens op een switchconsole worden meestal veroorzaakt door een afwijkende baudrate (bijvoorbeeld `115200` in plaats van `9600`, of foutieve flow control).

## Controle achteraf

- Test vanaf een regulier gebruikers- of server-VLAN of `10.250.10.21` volledig onbereikbaar is (alleen de jump host mag toegang hebben).
- Controleer of HTML5 Remote KVM, Virtual Media en `Serial-over-LAN` functioneren voordat de server in productie gaat.
- Verifieer dat BMC-gebeurtenissen (`SEL`) en inlogpogingen naar een centrale syslog- of SIEM-server worden doorgestuurd.
---
id: netwerk-latency-jitter-packetloss-voip-eisen
title: Latency, jitter en packet loss meten voor VoIP-netwerken
category: netwerken
subcategory: Prestaties
description: Overzicht van kwaliteitsnormen, meetmethoden en troubleshooting voor latency, jitter en packet loss bij VoIP en realtime verkeer.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VoIP, QoS, TCP/IP]
tags: [latency, jitter, packet loss, voip, rtp, sip, mos, qos, dscp, ping, iperf3, mtr, spraakkwaliteit]
wp: [B1-K2-W2, P2-K2-W1]
related: [qos-concept, ping-tracert-pathping-traceroute, wireshark-tcpdump-filters]
status: practice
errorcodes: []
source: IETF RFC-standaarden en netwerkbeheerdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Deze referentie biedt streefwaarden en praktische meetmethoden voor **latency**, **jitter** en **packet loss**, zodat je gericht kunt beoordelen of een netwerk geschikt is voor VoIP (`SIP`/`RTP`) en oorzaken van slechte spraakkwaliteit kunt opsporen.

## Kwaliteitsnormen voor VoIP

Spraakverkeer over IP gebruikt doorgaans **UDP** met het **Real-time Transport Protocol (`RTP`)**. Anders dan bij TCP worden verloren pakketten niet opnieuw verstuurd, omdat een vertraagd spraakpakket te laat aankomt om nog hoorbaar af te spelen.

- **Latency (vertraging):** De tijd die een pakket nodig heeft van verzender naar ontvanger (`one-way latency`). Met `ping` meet je de **Round-Trip Time (`RTT`)**, wat grofweg tweemaal de enkele vertraging is bij symmetrische routing.
- **Jitter:** De variatie in vertraging tussen opeenvolgende pakketten. Een jitterbuffer op het toestel vlakt kleine schommelingen af, maar voegt zelf extra vertraging toe.
- **Packet loss:** Het percentage verzonden pakketten dat de bestemming niet bereikt of te laat aankomt voor de jitterbuffer.

| Metriek | Streefwaarde (Goed) | Grenswaarde (Acceptabel) | Problematisch | Merkbaar effect tijdens gesprek |
| --- | --- | --- | --- | --- |
| One-way latency (ITU-T G.114) | Onder 100 ms | 100 – 150 ms | Boven 150 ms | Sprekers praten door elkaar, merkbare pauzes |
| Round-Trip Time (`RTT`) | Onder 200 ms | 200 – 300 ms | Boven 300 ms | Trage interactie en versterkte echo |
| Jitter | Onder 20 ms | 20 – 30 ms | Boven 30 ms | Robotachtige stem, stotterende of hakkelende audio |
| Packet loss | Onder 0,5% | 0,5% – 1% | Boven 1% | Wegvallende lettergrepen of stiltefragmenten |
| `MOS` (Mean Opinion Score, 1–5) | 4,0 – 4,4 | 3,6 – 3,9 | Onder 3,5 | Slechte verstaanbaarheid, gebruikers klagen |

Voor stabiele VoIP-prestaties op belaste verbindingen markeer je verkeer met **Quality of Service (`QoS`)**: `DSCP EF` (waarde `46`) voor `RTP`-spraakmedia en `DSCP CS3` (`24`) of `AF31` (`26`) voor `SIP`-signalering.

## Meet- en simulatiecommando's

Meet op Linux per tussenliggende hop de vertraging en pakketverlies met `mtr`, en simuleer een realistische G.711-spraakstroom (UDP, ~100 kbit/s, 160-byte payload) met `iperf3` naar een eigen meetserver.

```bash safe
# Vertraging en verlies per hop analyseren (50 probes)
mtr -r -c 50 -n 198.51.100.50

# UDP-jitter en packet loss meten met VoIP-pakketgrootte
iperf3 -c 198.51.100.50 -u -b 100k -l 160 -t 30
```

Op Windows meet je stabiliteit en tussenliggende hops met PowerShell en `pathping`.

```powershell safe
Test-Connection -ComputerName 198.51.100.50 -Count 20
pathping -n -q 25 198.51.100.50
```

Wil je in een afgesloten testlab controleren hoe een VoIP-telefoon of SBC reageert op slechte lijncondities, dan kun je tijdelijk vertraging, jitter en packet loss simuleren met Linux `tc netem` (en achteraf direct verwijderen).

```bash change
# Simulatie aanzetten op lab-interface eth0
sudo tc qdisc add dev eth0 root netem delay 60ms 15ms loss 1%

# Simulatie na de test direct weer verwijderen
sudo tc qdisc del dev eth0 root
```

## Voorbeeld

Onderstaande `iperf3`-uitvoer laat zien dat de verbinding naar de VoIP-meetserver `198.51.100.50` ruimschoots binnen de VoIP-eisen blijft (`4,218 ms` jitter en `0%` packet loss).

```text output
$ iperf3 -c 198.51.100.50 -u -b 100k -l 160 -t 30
Connecting to host 198.51.100.50, port 5201
[  5] local 10.20.30.15 port 49158 connected to 198.51.100.50 port 5201
- - - - - - - - - - - - - - - - - - - - - - - - -
[ ID] Interval           Transfer     Bitrate         Jitter    Lost/Total Datagrams
[  5]   0.00-30.00  sec   366 KBytes   100 Kbits/sec  0.000 ms  0/2344 (0%)  sender
[  5]   0.00-30.01  sec   366 KBytes   100 Kbits/sec  4.218 ms  0/2344 (0%)  receiver
```

## Veelvoorkomende fouten

- **Alleen op gemiddelde ping-tijden vertrouwen:** Een gemiddelde `RTT` van `25 ms` lijkt goed, maar uitschieters naar `180 ms` tijdens piekverkeer veroorzaken alsnog hoge jitter en onverstaanbare gesprekken.
- **Bufferbloat op de internetrouter negeren:** Zonder traffic shaping en `QoS` vullen grote uploads of cloud-back-ups de WAN-buffer, waardoor VoIP-pakketten tientallen milliseconden moeten wachten.
- **ICMP-verlies op een tussenliggende router verkeerd interpreteren:** Routers beperken vaak ICMP-antwoorden (`control plane policing`). Alleen als het verlies doorloopt tot en met de laatste hop is er sprake van echt packet loss.
- **VoIP testen zonder achtergrondbelasting:** Een lege lijn meet bijna altijd goed; klachten ontstaan juist wanneer meerdere werkstations tegelijk bandbreedte gebruiken.

## Controle achteraf

- Herhaal de `iperf3`- en `mtr`-metingen tijdens realistische piekbelasting (bijvoorbeeld tijdens een grote upload) om te bevestigen dat `QoS` spraakverkeer voorrang geeft.
- Controleer met een packet capture (`tcpdump` of Wireshark) of de `DSCP EF`-markering op uitgaande en inkomende `RTP`-pakketten niet door een switch of firewall wordt gestript.
- Vergelijk je eigen metingen met de gespreksstatistieken (`MOS`, jitter, packet loss) in de VoIP-centrale of Session Border Controller (`SBC`).
