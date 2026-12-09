---
id: python-firewalllog-top-talkers
title: Python-script: de grootste verkeersbronnen uit een firewall-log halen
category: netwerken
subcategory: Analyse en monitoring
description: Een Python-script dat een CSV-export van een firewall- of flowlog inleest en de bronnen, bestemmingen en poorten met de meeste verbindingen of bytes toont, met alleen de standaardbibliotheek.
kind: script
platform: Python
difficulty: gemiddeld
tech: [Netwerken, Python, Firewall, Analyse]
tags: [python, top-talkers, firewall-log, csv, counter, verkeersanalyse, bytes, script, flowlog]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Python-documentatie | https://docs.python.org/3/library/csv.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel zien wie het meeste verkeer veroorzaakt, bijvoorbeeld bij een volle internetverbinding of een vermoeden van misbruik.

## Verwacht formaat

Een CSV met kopregel, bijvoorbeeld:

```text
tijd,bron,bestemming,poort,protocol,bytes,actie
2026-12-09T10:00:01,10.10.20.55,203.0.113.10,443,tcp,152340,allow
```

Pas de kolomnamen in het script aan aan je eigen export.

## Script

`toptalkers.py`:

```python
import csv
import sys
from collections import Counter

if len(sys.argv) < 2:
    print("Gebruik: python toptalkers.py log.csv [aantal]")
    sys.exit(1)

bestand = sys.argv[1]
aantal = int(sys.argv[2]) if len(sys.argv) > 2 else 10

bytes_per_bron = Counter()
verbindingen_per_bron = Counter()
bytes_per_bestemming = Counter()
poorten = Counter()

with open(bestand, newline="", encoding="utf-8") as f:
    for rij in csv.DictReader(f):
        b = int(rij.get("bytes") or 0)
        bytes_per_bron[rij["bron"]] += b
        verbindingen_per_bron[rij["bron"]] += 1
        bytes_per_bestemming[rij["bestemming"]] += b
        poorten[f'{rij["protocol"]}/{rij["poort"]}'] += 1

def mb(x):
    return f"{x / 1_000_000:,.1f} MB"

print(f"Top {aantal} bronnen op bytes:")
for bron, b in bytes_per_bron.most_common(aantal):
    print(f"  {bron:<18} {mb(b):>12}  ({verbindingen_per_bron[bron]} verbindingen)")

print(f"\nTop {aantal} bestemmingen op bytes:")
for doel, b in bytes_per_bestemming.most_common(aantal):
    print(f"  {doel:<18} {mb(b):>12}")

print(f"\nTop {aantal} poorten op aantal verbindingen:")
for poort, n in poorten.most_common(aantal):
    print(f"  {poort:<10} {n}")
```

## Gebruik

```bash
python toptalkers.py export.csv 15
```

## Let op

- Logbestanden bevatten persoonsgegevens (wie bezocht wat). Ga er zorgvuldig mee om en verwijder exports na gebruik.
- Sterk afwijkende bronnen zijn een aanleiding voor nader onderzoek, geen bewijs van misbruik.

## Controle achteraf

- Vergelijk de grootste bron met de verkeersgrafiek van de firewall over dezelfde periode.
---
id: diagnosepad-wel-netwerk-geen-internet
title: Diagnosepad: wel netwerk, maar geen internet
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor een werkplek of locatie die lokaal wel verbinding heeft maar geen internet, waarbij je laag voor laag gateway, DNS, firewall, proxy en provider uitsluit.
kind: troubleshooting
platform: Windows en algemeen
difficulty: beginner
tech: [Netwerken, Troubleshooting, DNS, Routing]
tags: [geen-internet, diagnosepad, gateway, dns, proxy, ncsi, provider, firewall, stappenplan]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/troubleshoot/windows-client/networking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel bepalen waar de verbinding naar internet stopt.

## Stap 1: één apparaat of iedereen?

- **Alleen dit apparaat:** zoek op het apparaat (stap 2 en verder).
- **Iedereen op de locatie:** ga direct naar stap 5 (gateway, firewall, provider).

## Stap 2: IP-instellingen

```powershell
ipconfig /all
```

- Adres 169.254.x.x: geen DHCP-antwoord. Dit is een ander probleem (geen netwerk), zie het artikel over APIPA.
- Gateway ontbreekt of is verkeerd: controleer DHCP of de statische instellingen.

## Stap 3: gateway en internet op IP

```powershell
Test-NetConnection 10.10.20.1
Test-NetConnection 9.9.9.9
```

| Gateway | 9.9.9.9 | Richting |
| --- | --- | --- |
| Fout | Fout | Lokaal netwerk of VLAN-probleem |
| Goed | Fout | Routering, firewall of provider |
| Goed | Goed | DNS of proxy (stap 4) |

Let op: ICMP kan geblokkeerd zijn. Test dan ook een poort: `Test-NetConnection 9.9.9.9 -Port 443`.

## Stap 4: DNS en proxy

```powershell
Resolve-DnsName www.example.nl
netsh winhttp show proxy
```

- Naam lukt niet: DNS-server onbereikbaar of verkeerd ingesteld.
- Naam lukt wel maar browser niet: controleer de proxy-instellingen in Windows en de browser.

## Stap 5: locatie of firewall

- Controleer de WAN-status en het log van de firewall.
- Kijk of een recente wijziging (firewallregel, update, verlopen licentie van een filterdienst) samenvalt met het begin.
- Controleer bij de provider of er een storing is.

## Controle achteraf

- Na de oplossing werken ping naar de gateway, naamresolutie en een HTTPS-verbinding naar een externe website.
---
id: diagnosepad-een-website-onbereikbaar
title: Diagnosepad: één website werkt niet, de rest wel
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan om te bepalen of een probleem met één website ligt aan DNS, webfilter, certificaat, IPv6, MTU of de website zelf, met tests vanaf de werkplek en van buiten het netwerk.
kind: troubleshooting
platform: Windows en algemeen
difficulty: gemiddeld
tech: [Netwerken, Troubleshooting, DNS, HTTP]
tags: [website-onbereikbaar, diagnosepad, dns, webfilter, certificaat, ipv6, mtu, curl, stappenplan]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 9110 | https://datatracker.ietf.org/doc/html/rfc9110 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Uitzoeken waarom één specifieke website niet laadt terwijl internet verder werkt.

## Stap 1: ligt het aan de website zelf?

- Test via een mobiel netwerk (telefoon zonder wifi). Werkt het daar ook niet, dan ligt het waarschijnlijk aan de website.

## Stap 2: DNS

```powershell
Resolve-DnsName www.voorbeeld.nl
Resolve-DnsName www.voorbeeld.nl -Server 9.9.9.9
```

- Verschillend antwoord? Een interne DNS- of filterdienst geeft een ander adres (blokkade of verouderde cache).
- Geen antwoord intern, wel extern? Controleer de interne DNS-server en forwarders.

## Stap 3: verbinding en certificaat

```powershell
Test-NetConnection www.voorbeeld.nl -Port 443
curl.exe -v https://www.voorbeeld.nl/ -o NUL
```

De uitvoer van `curl -v` toont de TLS-handshake en certificaatfouten.

| Melding | Mogelijke oorzaak |
| --- | --- |
| Poort time-out | Firewall of webfilter blokkeert het doel |
| Certificaat van een andere naam of uitgever | TLS-inspectie of een blokkeringspagina |
| Verbinding verbroken na handshake | MTU-probleem of filter |

## Stap 4: IPv6

Heeft de website een AAAA-record en werkt IPv6 niet goed in het netwerk, dan kan de browser lang wachten.

```powershell
Test-NetConnection www.voorbeeld.nl -Port 443 -InformationLevel Detailed
curl.exe -4 -I https://www.voorbeeld.nl/
curl.exe -6 -I https://www.voorbeeld.nl/
```

Werkt `-4` wel en `-6` niet, onderzoek dan de IPv6-route.

## Stap 5: webfilter en firewall-log

Zoek op het adres van de website in de logs van de webfilter of firewall en controleer of en waarom het verkeer is geweigerd.

## Controle achteraf

- De website laadt, en je hebt vastgelegd welke stap de oorzaak was.
---
id: diagnosepad-apipa-169-254-adres
title: Diagnosepad: computer krijgt een 169.254.x.x-adres (APIPA)
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor een computer die geen DHCP-adres krijgt en zichzelf een APIPA-adres geeft, met controles op kabel, poort, VLAN, 802.1X, DHCP-relay en de DHCP-server.
kind: troubleshooting
platform: Windows en algemeen
difficulty: beginner
tech: [Netwerken, DHCP, Troubleshooting]
tags: [apipa, 169-254, geen-dhcp, ip-helper, dhcp-scope-vol, 802-1x, vlan, diagnosepad, ipconfig-renew]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 3927 | https://datatracker.ietf.org/doc/html/rfc3927 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vinden waarom een computer geen adres krijgt van de DHCP-server.

## Wat APIPA betekent

Een adres in **169.254.0.0/16** geeft Windows zichzelf als er **geen DHCP-antwoord** komt. Het is dus een symptoom, geen oorzaak.

## Stap 1: fysieke verbinding

- Brandt het lampje op netwerkkaart en switchpoort?
- `Get-NetAdapter` toont status *Up* en een snelheid?

## Stap 2: vernieuwen

```powershell
ipconfig /release
ipconfig /renew
```

## Stap 3: switchpoort

```text
show interfaces GigabitEthernet1/0/17 status
show running-config interface GigabitEthernet1/0/17
show authentication sessions interface GigabitEthernet1/0/17
```

- Zit de poort in het juiste VLAN?
- Is de poort *err-disabled* (bijvoorbeeld door port security)?
- Bij 802.1X: is de authenticatie gelukt? Zo niet, dan krijgt het apparaat geen toegang of komt het in een beperkt VLAN zonder DHCP.

## Stap 4: andere apparaten in hetzelfde VLAN

- Krijgen die wel een adres? Dan ligt het aan dit apparaat of deze poort.
- Krijgen die ook geen adres? Controleer de DHCP-relay (`ip helper-address`) op de gateway van dat VLAN, en de DHCP-server.

## Stap 5: DHCP-server

```powershell
Get-DhcpServerv4ScopeStatistics
```

- Scope vol (100 % gebruikt)? Verkort de leasetijd of vergroot de scope.
- Scope uitgeschakeld of server gestopt?
- Staat het MAC-adres op een weigerlijst (filter)?

## Controle achteraf

- `ipconfig` toont een adres uit de juiste scope, met gateway en DNS-servers.
---
id: diagnosepad-dubbel-ip-adres-conflict
title: Diagnosepad: IP-adresconflict (dubbel IP-adres) opsporen en oplossen
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan om te achterhalen welke twee apparaten hetzelfde IP-adres gebruiken, met ARP, switch-MAC-tabellen en DHCP-gegevens, en maatregelen om herhaling te voorkomen.
kind: troubleshooting
platform: Windows, Linux, switches
difficulty: gemiddeld
tech: [Netwerken, IPv4, ARP, DHCP]
tags: [ip-conflict, dubbel-ip, arp, arping, mac-adres, dhcp-reservering, conflict-detection, diagnosepad, statisch-adres]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 5227 | https://datatracker.ietf.org/doc/html/rfc5227 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een melding "Er is een IP-adresconflict" of een apparaat dat steeds wegvalt, terugvoeren op de twee betrokken apparaten.

## Symptomen

- Windows meldt een adresconflict.
- Een server of printer is af en toe onbereikbaar.
- De MAC-adressen in de ARP-tabel van de gateway wisselen voor hetzelfde IP-adres.

## Stap 1: de MAC-adressen vinden

Vanaf Linux in hetzelfde subnet:

```bash
sudo arping -I eth0 -c 4 10.10.30.25
```

Antwoorden van twee verschillende MAC-adressen bevestigen het conflict.

Op de gateway:

```text
show ip arp 10.10.30.25
```

Herhaal dit een paar keer; wisselend MAC-adres = conflict.

## Stap 2: de apparaten vinden

Zoek elk MAC-adres op in de MAC-adrestabel van de switches en volg het tot de poort (zie het artikel over een apparaat terugvinden tot op de switchpoort). Kijk ook in de DHCP-leases welk apparaat dat MAC-adres heeft.

## Stap 3: oorzaak

| Oorzaak | Oplossing |
| --- | --- |
| Statisch adres binnen het DHCP-bereik | Adres buiten het bereik kiezen of een reservering maken |
| Twee apparaten handmatig hetzelfde adres gegeven | IPAM bijhouden |
| Tweede DHCP-server (bijvoorbeeld een meegebrachte router) | Apparaat verwijderen, DHCP-snooping inschakelen |
| Teruggezette back-up of gekloonde VM | Adres aanpassen |

## Voorkomen

- Vaste adressen alleen buiten de DHCP-pool, en altijd vastleggen in IPAM.
- Conflictdetectie inschakelen op de Windows DHCP-server (de server pingt een adres voor het uitdelen).
- DHCP-snooping op de switches.

## Controle achteraf

- `arping` geeft nog maar één MAC-adres terug, en de ARP-tabel van de gateway blijft stabiel.
---
id: diagnosepad-voip-eenrichtingsgeluid
title: Diagnosepad: VoIP-gesprek met geluid in maar één richting
category: netwerken
subcategory: Spraak en video
description: Een stappenplan voor IP-telefonie waarbij de ene partij de andere niet hoort, met de gebruikelijke oorzaken: NAT, SIP ALG, firewallregels voor RTP, routering en verkeerde adressen in SDP.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, VoIP, SIP, NAT]
tags: [eenrichtingsgeluid, one-way-audio, sip, rtp, sip-alg, nat, sdp, firewall, diagnosepad]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 3261 | https://datatracker.ietf.org/doc/html/rfc3261 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De oorzaak vinden als een gesprek wel tot stand komt, maar het geluid maar één kant op gaat.

## Hoe een gesprek werkt

- **SIP** (meestal UDP/TCP 5060 of TLS 5061) zet het gesprek op.
- In het SIP-bericht staat in de **SDP** op welk IP-adres en welke poort het geluid verwacht wordt.
- Het geluid zelf gaat via **RTP** over een reeks UDP-poorten (vaak 10000–20000, afhankelijk van het systeem).

Komt het gesprek tot stand maar mist geluid, dan werkt SIP en gaat het mis bij RTP.

## Veelvoorkomende oorzaken

| Oorzaak | Uitleg |
| --- | --- |
| Privéadres in SDP | Het toestel geeft zijn interne adres door; de andere kant kan dat niet bereiken |
| SIP ALG op de router/firewall | Probeert adressen in SIP te herschrijven en doet dat verkeerd |
| RTP-poorten geblokkeerd | Firewall laat SIP toe maar niet de RTP-poorten |
| Asymmetrische routering | Het geluid komt via een ander pad terug en wordt door een firewall geweigerd |
| VPN zonder route terug | Het VoIP-netwerk kent het VPN-bereik niet |

## Onderzoeken

1. Leg een gesprek vast met Wireshark en gebruik **Telephony > VoIP Calls**.
2. Bekijk in de SDP het adres en de poort die elke kant opgeeft.
3. Controleer of RTP-pakketten in beide richtingen zichtbaar zijn, en op welke adressen.

## Oplossingen

- Zet **SIP ALG uit** op routers en firewalls (de meeste VoIP-aanbieders raden dit aan).
- Sta de RTP-poortreeks toe naar de juiste bestemmingen.
- Laat het toestel of de centrale zijn publieke adres kennen (via de instellingen van de centrale of een SBC).

## Controle achteraf

- Een testgesprek naar binnen en naar buiten heeft geluid in beide richtingen, en in Wireshark zijn twee RTP-stromen zichtbaar.
