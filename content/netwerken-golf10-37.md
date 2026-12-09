---
id: iot-segmentatie-camera-gebouwbeheer
title: IoT-apparaten veilig in het netwerk: segmentatie voor camera's, gebouwbeheer en slimme apparaten
category: netwerken
subcategory: Netwerkbeveiliging
description: Een aanpak om IoT-apparaten zoals camera's, toegangssystemen, printers en slimme schermen in een eigen segment te plaatsen met minimale toegang, inclusief inventarisatie, firewallregels en beheer.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IoT, Segmentatie, Firewall]
tags: [iot, segmentatie, camera, gebouwbeheer, vlan, firewallregels, default-wachtwoord, firmware, nvr]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat een kwetsbaar IoT-apparaat een opstap wordt naar de rest van het netwerk.

## Waarom IoT extra aandacht nodig heeft

- Vaak zelden of nooit bijgewerkt.
- Soms standaardwachtwoorden of onveilige diensten (Telnet, oude webinterfaces).
- Leveranciers willen soms toegang op afstand.

## Stap 1: inventariseren

Leg per apparaat vast: type, leverancier, eigenaar binnen de organisatie, adres, welke verbindingen het nodig heeft (naar wie, welke poorten), en of er updates komen.

## Stap 2: segmenten

| Segment | Inhoud |
| --- | --- |
| CAMERA | Camera's en recorder (NVR) |
| GEBOUW | Toegang, klimaat, liften, energiemeters |
| PRINT | Printers en MFP's |
| IOT-OVERIG | Slimme schermen, sensoren |

## Stap 3: regels (voorbeeld camera's)

| Van | Naar | Dienst | Toegestaan |
| --- | --- | --- | --- |
| Camera's | NVR | RTSP/fabrieksprotocol | Ja |
| Camera's | Internet | Alles | Nee |
| Camera's | Elkaar | Alles | Nee (isolatie) |
| Beveiligingswerkplekken | NVR | HTTPS/client | Ja |
| Beheer-VLAN | Camera's | HTTPS | Ja |
| NVR | NTP-server | NTP | Ja |

## Stap 4: beheer

- Standaardwachtwoorden direct wijzigen, per apparaat uniek, opslaan in de wachtwoordkluis.
- Onnodige diensten (UPnP, Telnet, cloudkoppeling) uitzetten.
- Firmware-updates inplannen en vastleggen.
- Toegang voor leveranciers alleen via een gecontroleerde route (jumphost, tijdelijke account).

## Controle achteraf

- Probeer vanuit het kantoor-VLAN een camera te bereiken: dat moet mislukken. Probeer vanaf een camera internet te bereiken: ook dat moet mislukken.
---
id: ztna-versus-vpn
title: Zero Trust Network Access (ZTNA) versus een klassieke VPN
category: netwerken
subcategory: Netwerkbeveiliging
description: Vergelijkt toegang op afstand via een klassieke VPN met ZTNA, waarbij gebruikers per toepassing toegang krijgen na controle van identiteit en apparaat, met voordelen, nadelen en een migratieaanpak.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Beveiliging, VPN, Zero trust]
tags: [ztna, vpn, zero-trust, toegang-per-applicatie, identiteit, apparaatcontrole, laterale-beweging, sase, thuiswerken]
wp: [B1-K2-W2, P2-K1-W1, B1-K3-W1]
status: general
source: NIST SP 800-207 | https://csrc.nist.gov/publications/detail/sp/800-207/final | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Advies geven over hoe medewerkers op afstand veilig bij interne toepassingen komen.

## Klassieke VPN

- Na inloggen krijgt het apparaat een adres **in het netwerk**.
- Daarna kan het (afhankelijk van firewallregels) veel systemen bereiken.
- Een gestolen account of besmette laptop heeft dus brede toegang.

## ZTNA

- De gebruiker krijgt toegang tot **specifieke toepassingen**, niet tot het netwerk.
- Bij elke verbinding wordt gecontroleerd: wie is het (identiteit met MFA), welk apparaat (beheerd, bijgewerkt, versleuteld), en mag deze gebruiker deze toepassing gebruiken?
- Toepassingen zijn niet direct vanaf internet zichtbaar; een connector binnen het netwerk maakt de verbinding van binnenuit.

## Vergelijking

| | VPN | ZTNA |
| --- | --- | --- |
| Toegang | Netwerk | Per toepassing |
| Controle | Bij inloggen | Bij elke verbinding, ook apparaatstatus |
| Laterale beweging na compromittering | Makkelijker | Beperkt |
| Gebruikerservaring | Verbinden en verbinding houden | Meestal transparant |
| Geschikt voor | Alle protocollen | Vooral web, RDP, SSH; niet alles wordt ondersteund |

## Migratieaanpak

1. Inventariseer welke toepassingen op afstand nodig zijn.
2. Begin met webtoepassingen en beheertoegang via ZTNA.
3. Houd de VPN voor uitzonderingen, met beperkte regels.
4. Bouw de VPN af als alles is overgezet.

## Controle achteraf

- Kan een ZTNA-gebruiker alleen de toegestane toepassingen bereiken, en wordt toegang geweigerd vanaf een niet-beheerd apparaat?
---
id: bastion-jumphost-beheertoegang
title: Een jumphost (bastion host) voor beheertoegang tot netwerk en servers
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe een jumphost als enige toegangspunt naar beheerinterfaces werkt, welke beveiligingseisen erbij horen (MFA, logging, minimale software) en hoe je firewallregels daarop afstemt.
kind: concept
platform: Windows, Linux
difficulty: gemiddeld
tech: [Netwerken, Beveiliging, Beheer]
tags: [jumphost, bastion, beheertoegang, mfa, sessielogging, paw, beheer-vlan, ssh, rdp]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheertoegang tot switches, firewalls en servers beperken tot één gecontroleerde route.

## Het principe

- Beheerinterfaces (SSH, HTTPS, RDP) accepteren **alleen** verbindingen vanaf de jumphost.
- Beheerders loggen eerst in op de jumphost, met MFA, en gaan van daaruit verder.
- Alle sessies worden gelogd.

## Eisen aan de jumphost

| Eis | Reden |
| --- | --- |
| MFA bij inloggen | Een gestolen wachtwoord is niet genoeg |
| Persoonlijke accounts | Herleidbaar wie wat deed |
| Minimale software, geen e-mail of webbrowsen | Klein aanvalsoppervlak |
| Sessie-opname of uitgebreide logging | Controle en onderzoek achteraf |
| Snel bijgewerkt | Kritiek systeem |
| Redundantie of noodprocedure | Beheer blijft mogelijk bij uitval |

## Firewallregels

| Van | Naar | Dienst |
| --- | --- | --- |
| Beheerderswerkplekken of VPN-beheergroep | Jumphost | RDP of SSH |
| Jumphost | Beheer-VLAN | SSH, HTTPS, SNMP |
| Overig | Beheer-VLAN | Geweigerd |

## Ook op de apparaten

Beperk op switches de toegang tot de beheerinterface:

```text
ip access-list standard BEHEER
 permit host 10.0.99.5
line vty 0 15
 access-class BEHEER in
 transport input ssh
```

## Controle achteraf

- Een SSH-poging naar een switch vanaf een gewone werkplek mislukt, vanaf de jumphost lukt hij en wordt hij gelogd.
---
id: beheer-vlan-out-of-band-management
title: Een beheer-VLAN en out-of-band-beheer inrichten
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit waarom beheerinterfaces van netwerkapparatuur in een apart beheer-VLAN horen, wat out-of-band-beheer toevoegt (consoleservers, aparte verbinding) en hoe je beide inricht.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VLAN, Beheer, Beveiliging]
tags: [beheer-vlan, out-of-band, oob, consoleserver, management-interface, svi, beheertoegang, segmentatie, noodtoegang]
wp: [B1-K2-W2, P2-K2-W1, B1-K3-W1]
status: general
source: IEEE 802.1Q | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheertoegang scheiden van gebruikersverkeer, en ook bij een netwerkstoring nog bij de apparatuur kunnen.

## Beheer-VLAN (in-band)

- Alle beheeradressen van switches, access points, UPS'en en iLO/iDRAC-poorten in één VLAN, bijvoorbeeld VLAN 10.
- Geen gebruikersapparaten in dat VLAN.
- Toegang alleen vanaf de jumphost of beheerwerkplekken (firewall of ACL).

Voorbeeld op een toegangsswitch:

```text
vlan 10
 name BEHEER
interface Vlan10
 ip address 10.10.10.21 255.255.255.0
ip default-gateway 10.10.10.1
```

Gebruik **niet** VLAN 1 als beheer-VLAN.

## Out-of-band-beheer

In-band-beheer valt weg als het netwerk zelf stuk is. Out-of-band (OOB) geeft een tweede, onafhankelijke route:

| Onderdeel | Functie |
| --- | --- |
| Consoleserver | Seriële verbindingen met de consolepoorten van switches en firewalls |
| Aparte beheerpoort | Speciale beheerpoort van een apparaat aangesloten op een apart beheernetwerk |
| Eigen verbinding | 4G/5G-router of aparte lijn naar het OOB-netwerk |

Zo kun je ook na een foute configuratiewijziging of uitval van de kern nog inloggen.

## Beveiliging van OOB

- Sterke authenticatie (MFA via VPN), logging.
- Het OOB-netwerk is geen achterdeur: zelfde of strengere eisen als de jumphost.

## Controle achteraf

- Test periodiek de consoletoegang naar kritieke apparaten via de consoleserver, ook met het productienetwerk uitgeschakeld (in een test).
---
id: openssl-certificaatketen-controleren
title: Een TLS-certificaatketen controleren met openssl s_client
category: netwerken
subcategory: TLS en certificaten
description: Laat zien hoe je met openssl s_client het certificaat en de tussencertificaten van een server bekijkt, ontbrekende tussencertificaten herkent, de vervaldatum en namen controleert en de TLS-versie test.
kind: command
platform: Linux, Windows
difficulty: gemiddeld
tech: [Netwerken, TLS, Certificaten, OpenSSL]
tags: [openssl, s-client, certificaatketen, tussencertificaat, sni, vervaldatum, san, tls-versie, troubleshooting]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: OpenSSL-documentatie | https://docs.openssl.org/master/man1/openssl-s_client/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Uitzoeken waarom sommige clients een certificaatfout geven terwijl de browser het goedkeurt, of controleren wat een server precies aanbiedt.

## Keten bekijken

```bash
openssl s_client -connect www.example.nl:443 -servername www.example.nl -showcerts </dev/null
```

- `-servername` stuurt de naam mee (SNI). Zonder die optie kan de server een ander certificaat tonen.
- In de uitvoer staat bij *Certificate chain* elk certificaat met `s:` (subject) en `i:` (uitgever).
- Onderaan: `Verify return code: 0 (ok)` betekent dat de keten klopt.

## Ontbrekend tussencertificaat

Een veelvoorkomende fout: de server stuurt alleen zijn eigen certificaat. Browsers vullen het tussencertificaat soms zelf aan, maar andere clients (scripts, apps, apparatuur) niet. Je ziet dan bijvoorbeeld:

```text
Verify return code: 21 (unable to verify the first certificate)
```

Oplossing: configureer op de server de volledige keten (servercertificaat plus tussencertificaten).

## Vervaldatum en namen

```bash
openssl s_client -connect www.example.nl:443 -servername www.example.nl </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

Controleer of de gebruikte naam in *Subject Alternative Name* staat.

## TLS-versie testen

```bash
openssl s_client -connect www.example.nl:443 -servername www.example.nl -tls1_2 </dev/null
openssl s_client -connect www.example.nl:443 -servername www.example.nl -tls1_3 </dev/null
```

## Op Windows

OpenSSL zit bij Git for Windows. Gebruik in PowerShell `$null |` in plaats van `</dev/null`.

## Controle achteraf

- De verify return code is 0, de naam staat in de SAN en de vervaldatum ligt ruim in de toekomst.
---
id: certificaatverloop-monitoren
title: Verlopende certificaten op tijd vinden en bewaken
category: netwerken
subcategory: TLS en certificaten
description: Legt uit waar certificaten in een organisatie zitten die kunnen verlopen, hoe je ze inventariseert en bewaakt met scripts en monitoringtools, en hoe automatische vernieuwing storingen voorkomt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, TLS, Certificaten, Monitoring]
tags: [certificaatverloop, monitoring, inventaris, acme, lets-encrypt, vervaldatum, storing, automatisering, certificaatbeheer]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W2]
status: general
source: IETF RFC 8555 | https://datatracker.ietf.org/doc/html/rfc8555 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat een verlopen certificaat onverwacht een dienst platlegt.

## Waar certificaten zitten

- Websites en load balancers.
- VPN-gateways en firewalls (SSL-VPN, beheerinterface).
- Mailservers (SMTP, IMAP).
- RADIUS-servers voor 802.1X-wifi.
- Interne toepassingen, LDAPS op domeincontrollers.
- Apparatuur zoals printers, UPS'en, controllers.

## Inventariseren

Maak een lijst met: naam, waar geïnstalleerd, uitgever, vervaldatum, eigenaar en hoe het wordt vernieuwd.

Snelle check van één dienst:

```bash
echo | openssl s_client -connect vpn.example.nl:443 -servername vpn.example.nl 2>/dev/null \
  | openssl x509 -noout -enddate
```

In PowerShell voor certificaten op een Windows-server:

```powershell
Get-ChildItem Cert:\LocalMachine\My | Where-Object NotAfter -lt (Get-Date).AddDays(60) |
  Select-Object Subject, NotAfter, Thumbprint
```

## Bewaken

- Monitoringtools (zoals Uptime Kuma, Zabbix of Nagios-plug-ins) kunnen de vervaldatum van HTTPS-diensten controleren.
- Stel meldingen in op 30 en 14 dagen voor verlopen.
- Neem niet-HTTPS-diensten (RADIUS, LDAPS, SMTP met STARTTLS) apart op.

## Automatisch vernieuwen

Gebruik waar mogelijk ACME (bijvoorbeeld Let's Encrypt) of een interne CA met automatische uitgifte. De geldigheidsduur van publieke certificaten wordt de komende jaren steeds korter, waardoor handmatig vernieuwen steeds minder haalbaar is.

## Controle achteraf

- Elk certificaat uit de inventaris staat in de monitoring, en voor elk is duidelijk wie het vernieuwt.
