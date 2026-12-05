---
id: netwerk-wifi-band-steering-airtime-fairness
title: Wi-Fi band steering en airtime fairness inzetten
category: netwerken
subcategory: Wi-Fi en draadloos
description: Uitleg en inrichting van band steering en airtime fairness om draadloze capaciteit op 2.4 GHz, 5 GHz en 6 GHz eerlijk te verdelen.
kind: concept
platform: Enterprise Wi-Fi (Cisco / Aruba / UniFi)
difficulty: gemiddeld
tech: [Wi-Fi, 802.11ax, 802.11v, RF-beheer]
tags: [wifi, band steering, airtime fairness, atf, 2.4 ghz, 5 ghz, 6 ghz, draadloos netwerk, access point, probe response, 802.11ax, rf optimalisatie]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [netwerk-wifi-wpa3-sae-owe-open-netwerken, wifi-wpa2-wpa3-enterprise-8021x, netwerk-dscp-cos-marking-vertrouwensgrens, poe-bekabeling-utp-glasvezel]
status: practice
errorcodes: []
source: Wi-Fi Alliance Technical Specifications | https://www.wi-fi.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik band steering en airtime fairness (ATF) wanneer draadloze kantoor- of schoolnetwerken last hebben van een overbelaste 2.4 GHz-band of wanneer enkele trage, ver weg staande clients de doorvoer van alle andere gebruikers op hetzelfde access point (AP) omlaag trekken.

## Werking van band steering en airtime fairness

Wi-Fi is een gedeeld half-duplex medium: op een kanaal kan steeds maar een zender tegelijk uitzenden (behalve bij geplande OFDMA/MU-MIMO-transmissies in Wi-Fi 6 en nieuwer). Zonder RF-optimalisatie kiezen clients vaak de sterkste 2.4 GHz-radio omdat 2.4 GHz minder demping heeft dan 5 GHz of 6 GHz. Daarnaast krijgt elke client standaard ongeveer evenveel frames, waardoor een trage client op 6 Mbps veel meer zendtijd (airtime) opeist dan een snelle client op 600 Mbps.

| Techniek | Doel | Werkingsmechanisme | Beste inzetmoment |
| --- | --- | --- | --- |
| Band steering | Dual-band clients naar 5/6 GHz sturen | Vertraagt 2.4 GHz probe responses of stuurt 802.11v BSS Transition-verzoeken | Dual-band SSID met drukke 2.4 GHz-omgeving |
| Airtime fairness (ATF) | Zendtijd eerlijk verdelen per client | Scheduler kent gelijke tijdsloten toe in plaats van gelijke pakketaantallen | Gemengde omgeving met oude en nieuwe clients |
| Minimum basic rate | Trage randverbindingen beperken | Schakelt lage datarates (bijv. 1-11 Mbps) uit zodat clients eerder roamen | Dicht op elkaar geplaatste zakelijke AP-cellen |
| Zendvermogen (TX-power) | Natuurlijke voorkeur voor 5 GHz | Zet 2.4 GHz circa 6-9 dB lager dan 5 GHz op hetzelfde AP | Altijd als basis voorafgaand aan band steering |

> [!VERIFIEER] De exacte CLI-commando's, benamingen (zoals *Band Select*, *ClientMatch* of *ATF*) en compatibiliteit met 802.11ax OFDMA verschillen sterk per Wi-Fi-leverancier en firmwareversie. Controleer vooraf de documentatie van je WLC of cloudcontroller.

## Configuratie en controlecommando's

Stel eerst het zendvermogen en de minimale datarates goed in voordat je band steering inschakelt. Hieronder staat een illustratief configuratievoorbeeld voor een zakelijke wireless controller (Cisco IOS-XE stijl) en een controle vanaf een Linux-werkstation:

```text change
! Voorbeeld WLC-profiel: schakel 802.11b-rates uit en activeer band select
wlan CONTOSO-CORP 10 CONTOSO-CORP
 band-select
 no shutdown
!
ap dot11 24ghz rate RATE_1M disable
ap dot11 24ghz rate RATE_2M disable
ap dot11 24ghz rate RATE_5_5M disable
ap dot11 24ghz rate RATE_11M disable
ap dot11 24ghz rate RATE_12M mandatory
```

Controleer op een Linux-client op welke frequentie, kanaalbreedte en bitrate de client daadwerkelijk is verbonden:

```bash safe
iw dev wlan0 link
```

## Voorbeeld

Op access point `AP-KANTOOR-01` in domein `contoso.local` zijn 28 clients verbonden. Na het verlagen van het 2.4 GHz-zendvermogen en het activeren van band steering en airtime fairness schuiven moderne laptops zoals `PC-BALIE-01` naar 5 GHz en blijft de kanaalbezetting gezond:

```text output
AP Name          : AP-KANTOOR-01
Site             : Hoofdkantoor-V2 (contoso.local)
Radio 2.4 GHz    : Ch 6 (20 MHz), TX 9 dBm, Clients: 4, Channel Util: 22%
Radio 5 GHz      : Ch 44 (40 MHz), TX 15 dBm, Clients: 24, Channel Util: 31%
Band Steering    : Prefer 5 GHz (802.11v BTM active)
Airtime Fairness : Enabled (Strict Mode: Off, VoIP WMM Exempt)

Client           MAC                Band    RSSI     Rate       Airtime%
PC-BALIE-01      00:1a:2b:3c:4d:10  5 GHz   -58 dBm  866 Mbps   3.1%
SCANNER-MAG-04   00:1a:2b:3c:4d:22  2.4 GHz -67 dBm  72 Mbps    4.8%
```

## Veelvoorkomende fouten

- **2.4 GHz harder laten zenden dan 5 GHz**: als 2.4 GHz een veel hoger RSSI heeft, negeren clients het band-steeringadvies of blijven ze traag terugvallen naar 2.4 GHz.
- **Agressieve band steering op IoT-netwerken**: oudere printers, barcode-scanners of 2.4 GHz-only sensoren kunnen verbindingsfouten krijgen als probe responses op 2.4 GHz te lang worden geblokkeerd. Gebruik voor IoT liever een apart 2.4 GHz-VLAN en SSID.
- **Strikte ATF combineren met spraakverkeer (VoIP) zonder uitzondering**: harde airtime-beperking kan jitter veroorzaken bij Wi-Fi-telefoons als WMM Voice-queues geen voorrang houden.
- **802.11b-datarates (1-11 Mbps) actief laten**: managementframes zoals beacons worden dan op 1 Mbps verzonden, wat onnodig veel airtime verspilt nog voordat een client data verstuurt.

## Controle achteraf

Controleer op de Wi-Fi-controller na 24 uur de verdeling van dual-band clients tussen 2.4 GHz en 5/6 GHz en verifieer op een Windows-client de gebruikte band en transmissiesnelheid:

```powershell safe
netsh wlan show interfaces
```

Streef ernaar dat minimaal 80% van de dual-band werkstations op 5 GHz of 6 GHz verbindt en dat de gemiddelde channel utilization onder de 50% blijft.

---
id: netwerk-wifi-wpa3-sae-owe-open-netwerken
title: WPA3-SAE, transition mode en OWE voor open Wi-Fi
category: netwerken
subcategory: Wi-Fi en draadloos
description: Vergelijking en veilige inrichting van WPA3-Personal (SAE), WPA2/WPA3 transition mode, Protected Management Frames en OWE voor open gastnetwerken.
kind: reference
platform: Enterprise Wi-Fi / Linux / Windows 11
difficulty: gemiddeld
tech: [WPA3-SAE, OWE, PMF, 802.11w]
tags: [wifi, wpa3, sae, dragonfly, owe, enhanced open, pmf, 802.11w, transition mode, gastnetwerk, krack, draadloze beveiliging]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [wifi-wpa2-wpa3-enterprise-8021x, netwerk-wifi-band-steering-airtime-fairness, firewall-zones-dmz-stateful-nat, wireshark-tcpdump-filters]
status: official
errorcodes: []
source: Wi-Fi Alliance WPA3 and Enhanced Open Specifications | https://www.wi-fi.org | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie wanneer je Wi-Fi-beveiliging moderniseert van WPA2-PSK naar WPA3-SAE of wanneer je een open gastnetwerk wilt versleutelen met OWE (Wi-Fi Certified Enhanced Open) zonder wachtwoord aan bezoekers uit te delen.

## Overzicht van moderne Wi-Fi-beveiligingsmodi

WPA3-Personal vervangt de kwetsbare 4-way PSK-handshake van WPA2 door **SAE** (Simultaneous Authentication of Equals, ook wel de Dragonfly-handshake). Hierdoor zijn offline woordenboekaanvallen op een afgevangen handshake niet meer mogelijk en biedt elke sessie Forward Secrecy. Bovendien maakt WPA3 **PMF** (Protected Management Frames, IEEE 802.11w) verplicht, wat vervalste deauthenticatie-aanvallen blokkeert. Voor open netwerken lost **OWE** (RFC 8110) het probleem van onversleuteld luchtverkeer op door per client via Diffie-Hellman een unieke encryptiesleutel af te spreken.

| Modus | Authenticatie | Versleuteling | PMF (802.11w) | 6 GHz toegestaan | Typisch gebruik |
| --- | --- | --- | --- | --- | --- |
| WPA2-Personal (PSK) | Gedeeld wachtwoord | AES-CCMP | Optioneel | Nee | Verouderde IoT-apparaten (apart VLAN) |
| WPA2/WPA3 Transition | PSK of SAE | AES-CCMP | Optioneel (capable) | Nee | Tijdelijke migratie van gemengde clients |
| WPA3-Personal (SAE) | SAE (Dragonfly) | AES-CCMP / GCMP | Verplicht | Ja | Moderne kleinzakelijke of thuisnetwerken |
| Open (geen encryptie) | Geen (evt. portal) | Geen (plaintext) | Uit | Nee | Alleen als uiterste noodzaak voor legacy |
| OWE (Enhanced Open) | Geen (opportunistisch) | Unieke AES-sessie | Verplicht | Ja | Moderne gastnetwerken en publieke hotspots |

> [!VERIFIEER] Op de 6 GHz-band (Wi-Fi 6E en Wi-Fi 7) zijn WPA2 en onversleutelde open SSID's door de standaard verboden; alleen WPA3 (SAE of Enterprise) en OWE zijn toegestaan. Controleer per AP-leverancier of *OWE Transition Mode* en *SAE Hash-to-Element (H2E)* ondersteund zijn.

## Configuratievoorbeeld voor OWE en WPA3-SAE

Op Linux-gebaseerde access points (`hostapd`) ziet een veilige WPA3-SAE configuratie met verplichte PMF en H2E er als volgt uit:

```text change
# /etc/hostapd/hostapd-wpa3.conf
interface=wlan0
ssid=Contoso-Devices
wpa=2
wpa_key_mgmt=SAE
rsn_pairwise=CCMP
ieee80211w=2
sae_pwe=2
sae_password=Sterk-Uniek-Wachtwoord-2026!
```

Voor een open gastnetwerk met OWE vervang je `wpa_key_mgmt=SAE` door `wpa_key_mgmt=OWE` en laat je het wachtwoord weg; `ieee80211w=2` blijft verplicht.

## Voorbeeld

Op werkstation `PC-BALIE-01` in het netwerk van `contoso.local` wordt gecontroleerd of de verbinding met het zakelijke SSID daadwerkelijk WPA3-SAE gebruikt en niet terugvalt op WPA2:

```powershell safe
netsh wlan show interfaces
```

```text output
Name                   : Wi-Fi
Description            : Intel(R) Wi-Fi 6E AX211 160MHz
State                  : connected
SSID                   : Contoso-Devices
BSSID                  : aa:bb:cc:11:22:33
Radio type             : 802.11ax
Authentication         : WPA3-Personal
Cipher                 : CCMP
Channel                : 44
Receive rate (Mbps)    : 1201
Transmit rate (Mbps)   : 1201
Signal                 : 88%
```

## Veelvoorkomende fouten

- **Aannemen dat OWE authenticatie biedt**: OWE versleutelt het dataverkeer door de lucht tegen passief afluisteren, maar controleert de identiteit van het access point niet. Een rogue AP kan nog steeds een kwaadaardig OWE-netwerk uitzenden; gebruik voor bedrijfsdata altijd WPA3-Enterprise (802.1X).
- **Verouderde clients verbinden met een Transition-SSID**: sommige oudere Windows 10-drivers en IoT-modules herkennen het PMF-capable vlaggetje in WPA2/WPA3 Transition Mode niet en weigeren te verbinden. Plaats legacy-apparatuur op een geisoleerd WPA2-VLAN.
- **WPA2/WPA3 Transition proberen te broadcasten op 6 GHz**: dit wordt door de controller geweigerd of clients op 6 GHz zien het SSID niet. Maak voor 6 GHz een WPA3-only of OWE-profiel aan.
- **Captive portal vergeten bij OWE-gastnetwerken**: OWE werkt prima samen met een captive portal voor gebruikersvoorwaarden, maar vereist op oudere apparaten eventueel *OWE Transition Mode* (een zichtbaar open SSID gekoppeld aan een verborgen OWE-SSID).

## Controle achteraf

Inspecteer een beacon-frame met `tcpdump` of Wireshark op het RSN Information Element (AKM Suite `00-0f-ac:8` voor SAE of `00-0f-ac:18` voor OWE en `MFPR = 1` voor verplichte PMF), of controleer op Windows de actieve profielen:

```powershell safe
netsh wlan show profiles name="Contoso-Devices" key=clear
```

Bevestig dat zowel authenticatie (`WPA3-Personal` of `OWE`) als de firewall-isolatie van het gast-VLAN actief zijn.

---
id: netwerk-dhcpv6-pd-prefix-delegation-isp
title: DHCPv6-PD prefixdelegatie vanaf een ISP configureren
category: netwerken
subcategory: IPv6 en routing
description: Procedure voor het aanvragen, verdelen en controleren van een gerouteerd IPv6-prefix via DHCPv6 Prefix Delegation (IA_PD) bij een internetprovider.
kind: procedure
platform: Linux / Cisco IOS / Routers
difficulty: gevorderd
tech: [IPv6, DHCPv6-PD, SLAAC, Router Advertisements]
tags: [ipv6, dhcpv6, dhcpv6-pd, prefix delegation, isp, ia-pd, ia-na, slaac, router advertisement, wan, subnetting, rfc 8415]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [ipv6-subnetting-slaac-dhcpv6, ipv6-basis, netwerk-happy-eyeballs-dual-stack-gedrag, firewall-zones-dmz-stateful-nat]
status: official
errorcodes: []
source: IETF RFC 8415 Dynamic Host Configuration Protocol for IPv6 | https://datatracker.ietf.org/doc/html/rfc8415 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik DHCPv6 Prefix Delegation (DHCPv6-PD, RFC 8415) wanneer je een router of firewall aansluit op een internetprovider (ISP) die een compleet IPv6-blok (bijvoorbeeld een `/56` of `/48`) dynamisch of statisch toewijst zodat je daarachter meerdere interne `/64`-VLAN's kunt routeren zonder NAT.

## Hoe DHCPv6-PD werkt

Bij IPv6 krijgt een bedrijfsrouter (`RTR-EDGE-01`) vaak twee afzonderlijke opties van de ISP-router over UDP-poort 546 (client) en 547 (server) via multicastadres `ff02::1:2`: een **IA_NA** (een enkel adres voor de WAN-interface, of alleen link-local) en een **IA_PD** (een gerouteerd prefix voor de achterliggende LAN-netwerken). De uitwisseling verloopt via de vier stappen **Solicit -> Advertise -> Request -> Reply (SARR)**. Zodra het prefix binnen is, knipt de router per intern VLAN een eigen `/64`-subnet af en deelt adressen uit via SLAAC (Router Advertisements) of een interne DHCPv6-server.

| ISP-prefixgrootte | Aantal beschikbare `/64`-VLAN's | Gebruikelijk profiel | Opmerking voor ontwerp |
| --- | --- | --- | --- |
| `/48` | 65.536 | Zakelijke glasvezel / hoofdkantoor | Ruim voldoende voor gestructureerde VLAN-nummering |
| `/56` | 256 | MKB-vestiging / thuiswerkplek | Standaard aanbevolen minimum voor meerdere VLAN's |
| `/60` | 16 | Kleine consumentenaansluiting | Beperkt aantal subnetten; plan VLAN-ID's strak |
| `/64` | 1 | Enkel LAN (geen verdere subnetting) | Onvoldoende voor meerdere gesegmenteerde VLAN's |

> [!VERIFIEER] Sommige ISP's (zoals KPN, Ziggo Zakelijk of Odido) eisen een specifiek *prefix hint* (`/48` of `/56`), een PPPoE-tunnel op een VLAN (bijv. VLAN 6) of alleen `IA_PD` zonder `IA_NA`. Controleer de ISP-specificaties voordat je de WAN-configuratie uitrolt.

## Stappenplan op Linux (systemd-networkd)

Configureer de WAN-interface (`eth0`) om een prefix aan te vragen en de LAN-interface (`eth1`) om automatisch een `/64`-subnet uit het gedelegeerde prefix te gebruiken en via Router Advertisements uit te delen:

```text change
# /etc/systemd/network/10-wan.network
[Match]
Name=eth0

[Network]
DHCP=ipv6
IPv6AcceptRA=yes

[DHCPv6]
WithoutRA=solicit
PrefixDelegationHint=::/56
```

```text change
# /etc/systemd/network/20-lan-vlan10.network
[Match]
Name=eth1

[Network]
IPv6SendRA=yes
DHCPPrefixDelegation=yes

[DHCPPrefixDelegation]
UplinkInterface=eth0
SubnetId=0x10
Announce=yes
```

Herlaad daarna de netwerkconfiguratie op de router:

```bash change admin
networkctl reload
```

## Voorbeeld

Op router `RTR-EDGE-01` van `contoso.local` delegeert de ISP het prefix `2001:db8:4200::/56`. De router wijst subnet `0x10` toe aan het kantoor-VLAN (`eth1`) en `0x20` aan het server-VLAN (`eth2`):

```text output
root@RTR-EDGE-01:~# ip -6 addr show dev eth1
3: eth1: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP qlen 1000
    inet6 2001:db8:4200:10::1/64 scope global dynamic mngtmpaddr noprefixroute
       valid_lft 86120sec preferred_lft 42920sec
    inet6 fe80::21a:2bff:fe3c:4d01/64 scope link
       valid_lft forever preferred_lft forever

root@RTR-EDGE-01:~# ip -6 route show
2001:db8:4200:10::/64 dev eth1 proto kernel metric 256 pref medium
2001:db8:4200:20::/64 dev eth2 proto kernel metric 256 pref medium
unreachable 2001:db8:4200::/56 proto dhcp metric 1024 pref medium
default via fe80::1 dev eth0 proto ra metric 1024 pref medium
```

Let op de `unreachable`-route voor het volledige `/56`-blok: die voorkomt routingloops naar de ISP voor ongebruikte `/64`-subnetten binnen je eigen blok.

## Veelvoorkomende fouten

- **Firewall blokkeert DHCPv6 of ICMPv6 op de WAN-poort**: als inkomend UDP-verkeer naar poort 546 (vanaf link-local `fe80::/10`) of ICMPv6 Router Advertisements worden geblokkeerd, ontvangt de router nooit een lease of default gateway.
- **Kleiner dan `/64` subnetten op een LAN-VLAN**: SLAAC vereist volgens de standaard een `/64`-prefix. Gebruik je een `/80` of `/96`, dan krijgen Windows-, Android- en macOS-clients geen automatisch adres.
- **Dynamisch ISP-prefix hardcoden in firewallregels**: bij niet-statische zakelijke lijnen kan het prefix na een herstart wijzigen. Gebruik waar mogelijk prefix-onafhankelijke regels (op basis van interface-ID of dynamische firewall-objecten).
- **Vergeten de `unreachable` / null-route voor het hele PD-blok aan te maken**: pakketten voor ongebruikte adressen in je `/56` stuiteren anders heen en weer tussen jouw router en de ISP-router tot de Hop Limit op nul staat.

## Controle achteraf

Controleer live of de DHCPv6-PD-uitwisseling op de WAN-interface slaagt en of interne clients een globaal adres krijgen:

```bash safe
tcpdump -ni eth0 udp port 546 or udp port 547 -c 4
```

Verifieer vervolgens vanaf een client in het LAN de IPv6-connectiviteit richting internet met `ping -6` en controleer de actieve routes op `RTR-EDGE-01` via `ip -6 route show`.

---
id: netwerk-happy-eyeballs-dual-stack-gedrag
title: Happy Eyeballs en dual-stack gedrag analyseren
category: netwerken
subcategory: IPv6 en routing
description: Uitleg over RFC 8305 Happy Eyeballs in dual-stack netwerken en hoe je gemaskeerde IPv6-storingen opspoort met gerichte tests.
kind: troubleshooting
platform: Platformonafhankelijk (Windows / Linux / macOS)
difficulty: gemiddeld
tech: [IPv6, IPv4, Dual-Stack, DNS]
tags: [happy eyeballs, rfc 8305, dual-stack, ipv6, ipv4, aaaa, dns, fallback, tcp, connectie vertraging, netwerk troubleshooting, browser]
wp: [B1-K2-W1, B1-K3-W1, P2-K2-W2]
related: [ipv6-basis, dns-resolving-proces, netwerk-dhcpv6-pd-prefix-delegation-isp, wireshark-tcpdump-filters]
status: official
errorcodes: []
source: IETF RFC 8305 Happy Eyeballs Version 2 | https://datatracker.ietf.org/doc/html/rfc8305 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze troubleshootinggids wanneer een dual-stack netwerk (IPv4 en IPv6 tegelijk) in de browser prima lijkt te werken, maar specifieke applicaties, API-koppelingen of CLI-tools traag reageren of timeouts geven door een kapot IPv6-pad.

## Hoe Happy Eyeballs werkt (RFC 8305)

Wanneer een hostname zowel een `AAAA`-record (IPv6) als een `A`-record (IPv4) heeft, geven besturingssystemen volgens RFC 6724 standaard voorrang aan IPv6. Als het IPv6-pad echter verbroken is (bijvoorbeeld door een firewallregel of routingfout), zou een client zonder optimalisatie 20 tot 75 seconden wachten op een TCP-timeout voordat IPv4 wordt geprobeerd.

**Happy Eyeballs v2 (RFC 8305)** voorkomt deze merkbare vertraging door de verbindingsopbouw slim te laten racen:
1. De client vraagt `AAAA`- en `A`-records gelijktijdig op bij de DNS-resolver.
2. Komt het `A`-record eerder binnen dan `AAAA`, dan wacht de client kort (typisch circa 50 ms) om IPv6 een eerlijke kans te geven.
3. De client start een TCP SYN naar het eerste IPv6-adres en zet een korte timer (typisch circa 250 ms).
4. Is er binnen 250 ms geen IPv6 SYN-ACK, dan start de client parallel een TCP SYN naar het IPv4-adres. De eerste succesvolle handshake wint en de andere poging wordt afgebroken.

| Gedragstype | Voorkeur | Wachttijd bij kapotte IPv6 | Voorbeelden |
| --- | --- | --- | --- |
| Happy Eyeballs v2 (RFC 8305) | IPv6 eerst, race na ~250 ms | Nauwelijks merkbaar (~250 ms) | Chrome, Firefox, Edge, Safari, moderne `curl` |
| Happy Eyeballs v1 (RFC 6555) | IPv6 eerst, vaste fallback | Kort (~150-300 ms) | Oudere browsers en HTTP-bibliotheken |
| Sequentiele fallback (RFC 6724) | IPv6 eerst tot OS-timeout | 20 tot 75 seconden vertraging | Oudere CLI-tools, Python/Java-scripts, legacy ERP |
| Statische IPv4-only client | Alleen `A`-record | Geen IPv6-poging | Verouderde interne services zonder IPv6-stack |

> [!VERIFIEER] De exacte timers (zoals 50 ms Resolution Delay en 250 ms Connection Attempt Delay) zijn aanbevelingen uit RFC 8305; browsers en besturingssystemen kunnen hier licht van afwijken of de snelste familie tijdelijk cachen.

## Gemaskeerde IPv6-storingen blootleggen

Omdat browsers via Happy Eyeballs razendsnel terugvallen op IPv4, blijft een kapotte IPv6-route soms maandenlang onopgemerkt totdat een script of mailserver zonder Happy Eyeballs vastloopt. Forceer tijdens diagnose altijd expliciet IPv6 en IPv4 los van elkaar:

```bash safe
curl -6 -I --connect-timeout 5 https://portal.contoso.local
curl -4 -I --connect-timeout 5 https://portal.contoso.local
```

Controleer op Windows ook de adresvoorkeurtabel (prefix policy) om te zien of IPv6 daadwerkelijk boven IPv4 staat geprioriteerd:

```powershell safe
netsh interface ipv6 show prefixpolicies
```

## Voorbeeld

Op werkstation `PC-BALIE-01` meldt een gebruiker dat een intern PowerShell-script naar `SRV-01` (`portal.contoso.local`, met `2001:db8:10::5` en `10.20.10.5`) 21 seconden hangt, terwijl de webpagina in Edge direct laadt. Gescheiden `curl`-tests tonen de echte oorzaak:

```text output
$ curl -6 -I --connect-timeout 5 https://portal.contoso.local
curl: (28) Failed to connect to portal.contoso.local port 443 after 5003 ms: Timeout was reached

$ curl -4 -I --connect-timeout 5 https://portal.contoso.local
HTTP/2 200
server: nginx
date: Wed, 02 Dec 2026 10:15:12 GMT

$ curl -v -I https://portal.contoso.local 2>&1 | grep -E "Trying|Connected"
*   Trying [2001:db8:10::5]:443...
*   Trying 10.20.10.5:443...
* Connected to portal.contoso.local (10.20.10.5) port 443
```

In het derde commando is Happy Eyeballs direct zichtbaar: `curl` probeert eerst `[2001:db8:10::5]`, maar na het uitblijven van een antwoord wint `10.20.10.5`. De oorzaak bleek een ontbrekende IPv6-firewallregel op poort 443 richting `SRV-01`.

## Veelvoorkomende fouten

- **Alleen testen met een webbrowser**: een snelle pagina-inlaadtijd bewijst niet dat IPv6 werkt; de browser verbergt een dode IPv6-route automatisch achter IPv4.
- **Alleen `AAAA`-records publiceren terwijl de service niet op IPv6 luistert**: clients zonder Happy Eyeballs lopen dan bij elke verbinding tegen een timeout of `Connection refused` aan.
- **PMTUD-blackhole op IPv6 missen**: de kleine TCP SYN/SYN-ACK slaagt via IPv6 (zodat Happy Eyeballs IPv6 kiest en IPv4 afbreekt), maar grote TLS-certificaten blijven hangen omdat ICMPv6 *Packet Too Big* (type 2) wordt geblokkeerd.
- **IPv6 volledig uitschakelen op Windows als snelle oplossing**: dit verstoort interne Windows-onderdelen en verbergt de onderliggende netwerkfout; herstel liever de route of verwijder foutieve `AAAA`-records.

## Controle achteraf

Voer na het herstellen van de IPv6-route of firewallregel opnieuw `curl -6 -I https://portal.contoso.local` uit en controleer in Wireshark met onderstaande filter of de verbinding direct over IPv6 tot stand komt zonder parallelle IPv4-fallback:

```text safe
(ipv6.addr == 2001:db8:10::5 || ip.addr == 10.20.10.5) && tcp.flags.syn == 1
```

---
id: netwerk-dscp-cos-marking-vertrouwensgrens
title: QoS DSCP en CoS marking en de vertrouwensgrens
category: netwerken
subcategory: QoS en verkeersbeheer
description: Referentie voor het classificeren en markeren van netwerkverkeer met L2 CoS en L3 DSCP en het juist plaatsen van de QoS-vertrouwensgrens.
kind: reference
platform: Enterprise Switches / Routers (Cisco IOS / Linux)
difficulty: gevorderd
tech: [QoS, DSCP, 802.1p CoS, DiffServ]
tags: [qos, dscp, cos, 802.1p, trust boundary, vertrouwensgrens, diffserv, ef, af41, cs3, voip, switching]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [osi-en-tcpip-model, spanning-tree-stp-rstp-uitleg, netwerk-wifi-band-steering-airtime-fairness, wireshark-tcpdump-filters]
status: official
errorcodes: []
source: IETF RFC 4594 Configuration Guidelines for DiffServ Service Classes | https://datatracker.ietf.org/doc/html/rfc4594 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie bij het ontwerpen of controleren van Quality of Service (QoS) op switches en routers, zodat tijdkritisch verkeer zoals VoIP en videoconferencing voorrang krijgt bij congestie zonder dat onbetrouwbare eindpunten het netwerk kunnen misbruiken.

## Verschil tussen CoS (Laag 2) en DSCP (Laag 3)

QoS-markeringen geven pakketten een prioriteitslabel mee waarop routers en switches later queuing- en dropbeslissingen baseren:
- **CoS (Class of Service, IEEE 802.1p)**: een 3-bits veld (waarden 0 tot en met 7) binnen een 802.1Q VLAN-tag. CoS bestaat alleen op getagde Laag 2-links (trunks of voice-VLAN's) en verdwijnt zodra een pakket wordt gerouteerd over Laag 3.
- **DSCP (Differentiated Services Code Point, RFC 2474)**: een 6-bits veld (waarden 0 tot en met 63) in de IPv4- of IPv6-header. DSCP blijft end-to-end behouden over routers en VPN-tunnels heen.

| Verkeersklasse | DSCP-naam | DSCP (decimaal) | CoS (802.1p) | Typische toepassing |
| --- | --- | --- | --- | --- |
| Telephony (Realtime) | EF | 46 | 5 | VoIP-spraakpakketten (RTP), lage jitter vereist |
| Multimedia Conferencing | AF41 | 34 | 4 | Teams/Zoom-video, interactieve streams |
| Signaling | CS3 | 24 | 3 | SIP-gespreksopbouw, telefoniesignalering |
| Transactional Data | AF21 | 18 | 2 | ERP, databasequery's, citrix/RDP |
| Standard (Best Effort) | DF / CS0 | 0 | 0 | Regulier webverkeer, e-mail, bestandsdeling |
| Low-Priority (Scavenger) | CS1 | 8 | 1 | Back-ups, grote updates, bulk-synchronisatie |

## De QoS-vertrouwensgrens (Trust Boundary)

De **vertrouwensgrens** is het punt in het netwerk waar je binnenkomende QoS-markeringen accepteert. Eindgebruikers-pc's horen vrijwel nooit binnen de vertrouwensgrens, omdat een applicatie of gebruiker eigen verkeer als `EF (46)` kan markeren en zo de echte spraakwachtrij kan verdringen.

- **Access-poort met alleen een pc**: niet vertrouwen; remarkeer inkomend verkeer naar `DSCP 0` (of classificeer expliciet op basis van poort/subnet via een beleid).
- **Access-poort met beheerde IP-telefoon en doorgeluste pc**: voorwaardelijk vertrouwen (*conditional trust* via CDP/LLDP) op de switch, waarbij de telefoon het pc-verkeer op zijn eigen PC-poort reset naar `CoS 0` / `DSCP 0` en alleen spraak in het Voice-VLAN met `EF (46)` doorlaat.
- **Switch-uplinks en routers in het kernnetwerk**: vertrouw DSCP op interne trunks nadat de randswitches alles schoon hebben gemarkeerd.

> [!VERIFIEER] Op moderne Cisco Catalyst (IOS-XE) switches wordt MQC (*Modular QoS CLI* met `class-map` en `policy-map`) gebruikt in plaats van de oudere `mls qos trust`-commando's. Controleer per switchserie of QoS via MQC of Auto-QoS wordt geconfigureerd.

## Voorbeeldconfiguratie op een access-switch

Onderstaand MQC-sjabloon voor `SW-ACCESS-01` herkent VoIP-verkeer uit het voice-subnet en reset overig onvertrouwd werkstationverkeer naar Best Effort (`DSCP 0`):

```text change
class-map match-any CM-VOIP-MEDIA
 match dscp ef
!
policy-map PM-ACCESS-EDGE
 class CM-VOIP-MEDIA
  set dscp ef
 class class-default
  set dscp default
!
interface GigabitEthernet1/0/12
 service-policy input PM-ACCESS-EDGE
```

## Voorbeeld

Op switch `SW-ACCESS-01` (`10.20.10.5`) controleert de beheerder op poort `Gi1/0/12` of inkomend werkstationverkeer dat onterecht gemarkeerd binnenkwam netjes wordt teruggezet naar `default (0)`, terwijl spraakverkeer op `ef (46)` blijft staan:

```text output
SW-ACCESS-01# show policy-map interface GigabitEthernet1/0/12 input
 GigabitEthernet1/0/12

  Service-policy input: PM-ACCESS-EDGE

    Class-map: CM-VOIP-MEDIA (match-any)
      14820 packets, 3112200 bytes
      Match: dscp ef (46)
      QoS Set
        dscp ef
          Marker statistics: Disabled

    Class-map: class-default (match-any)
      295410 packets, 384033000 bytes
      Match: any
      QoS Set
        dscp default
          Marker statistics: Disabled
```

## Veelvoorkomende fouten

- **DSCP blind vertrouwen op elke werkstationpoort**: kwaadwillende of verkeerd geconfigureerde software kan bulkverkeer als `EF` markeren en echte telefoongesprekken onverstaanbaar maken.
- **Alleen op CoS vertrouwen over gerouteerde links**: zodra verkeer een Laag 3-router of WAN-link passeert, vervalt de 802.1Q-header en daarmee de CoS-waarde. Gebruik DSCP als leidend kenmerk door het hele netwerk.
- **Wel markeren, maar geen queuing of policing configureren**: een DSCP-waarde alleen geeft een pakket geen voorrang. Pas wanneer uitgaande interfaces wachtrijen (zoals Priority Queue voor `EF`) en bandbreedtelimieten toepassen, werkt QoS bij verzadiging.
- **Vergeten dat ISP's DSCP vaak overschrijven**: over publiek internet wordt DSCP meestal gereset naar `0`. Voor behoud van QoS tussen vestigingen is een zakelijke MPLS/SD-WAN-dienst met QoS-SLA nodig.

## Controle achteraf

Controleer op de switch of de tellers onder de juiste klassen oplopen (`show policy-map interface`) en verifieer op een Linux-server of spiegelpoort met `tcpdump` de werkelijke DSCP-waarde (`tos 0xb8` komt overeen met `DSCP 46` / `EF`):

```bash safe
tcpdump -ni eth0 -v "(ip[1] & 0xfc) >> 2 == 46" -c 5
```

Controleer in Wireshark aanvullend met het displayfilter `ip.dsfield.dscp == 46` dat alleen goedgekeurd spraakverkeer de `EF`-markering behoudt voorbij de vertrouwensgrens.
