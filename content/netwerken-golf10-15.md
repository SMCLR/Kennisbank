---
id: apparaat-terugvinden-switchpoort-mac-trace
title: Een apparaat terugvinden tot op de switchpoort met ARP, MAC-tabel en CDP/LLDP
category: netwerken
subcategory: Switching en toegang
description: Een stappenplan om vanaf een IP-adres de fysieke switchpoort te vinden waarop een apparaat is aangesloten, door ARP-tabel, MAC-adrestabel en buurinformatie switch voor switch te volgen.
kind: procedure
platform: Cisco IOS en andere managed switches
difficulty: gemiddeld
tech: [Netwerken, Switching, ARP, CDP, LLDP]
tags: [mac-trace, switchpoort, arp, mac-adrestabel, cdp, lldp, apparaat-zoeken, uplink, port-channel]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IEEE 802-standaarden | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onbekend of storend apparaat (een rogue DHCP-server, een apparaat met een dubbel IP-adres, een besmette pc) fysiek lokaliseren.

## Stappen

1. **IP naar MAC.** Vraag op de gateway (router of L3-switch) het MAC-adres op:

```text
show ip arp 10.20.30.45
```

2. **MAC naar poort** op de kern- of distributieswitch:

```text
show mac address-table address 001a.2b3c.4d5e
```

3. **Is het een uplink?** Wijst de uitvoer naar een uplink of port-channel, kijk dan welke switch daaraan hangt:

```text
show cdp neighbors GigabitEthernet1/0/48 detail
show lldp neighbors GigabitEthernet1/0/48 detail
```

4. **Volgende switch.** Log in op die buurswitch en herhaal stap 2.
5. **Access-poort gevonden** als de poort geen uplink is en de MAC-adrestabel daar maar één of enkele adressen toont.

```text
show interfaces GigabitEthernet1/0/17 status
show running-config interface GigabitEthernet1/0/17
```

6. Zoek in de patchdocumentatie welke wandcontactdoos bij die poort hoort.

## Valkuilen

- Achter een access-poort zit een extra (unmanaged) switch of een IP-telefoon met pc: dan zie je meerdere MAC-adressen op één poort.
- Het MAC-adres staat niet in de tabel: het apparaat is te lang stil geweest. Ping het eerst, dan verschijnt het weer.

## Controle achteraf

- Zet de gevonden poort (in overleg) tijdelijk uit en controleer dat het apparaat niet meer bereikbaar is.
---
id: ethernet-auto-mdix-straight-crossover
title: Auto-MDI-X, straight-through en crossover-kabels: wat nog nodig is
category: netwerken
subcategory: Bekabeling en Ethernet
description: Legt uit waarom vroeger crossover-kabels nodig waren tussen gelijke apparaten, hoe Auto-MDI-X dat overbodig maakt en in welke uitzonderingen je nog op de kabelsoort moet letten.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Ethernet, Bekabeling]
tags: [auto-mdix, mdi, mdi-x, crossover-kabel, straight-through, t568a, t568b, gigabit, bekabeling]
wp: [B1-K1-W3, B1-K2-W1]
status: general
source: IEEE 802.3 | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Weten wanneer een kabelsoort nog uitmaakt, bijvoorbeeld bij oude apparatuur of in een simulator.

## Vroeger

Bij 10 en 100 Mbit/s gebruikt Ethernet twee aderparen: één om te zenden en één om te ontvangen. Een pc (MDI) en een switch (MDI-X) hebben die paren gekruist, dus een **straight-through**-kabel werkt. Tussen twee gelijke apparaten (switch–switch, pc–pc) was een **crossover**-kabel nodig.

## Nu: Auto-MDI-X

Moderne netwerkkaarten en switches detecteren zelf of zenden en ontvangen moeten worden omgedraaid. Bij gigabit Ethernet worden alle vier de paren in beide richtingen gebruikt, en is het aanpassen aan de kabel onderdeel van de standaard. Een gewone kabel volstaat dus vrijwel altijd.

## Uitzonderingen

- Sommige oudere 100 Mbit/s-apparaten hebben geen Auto-MDI-X.
- Op sommige apparaten werkt Auto-MDI-X alleen met auto-negotiation. Wie snelheid en duplex vast instelt, kan Auto-MDI-X daarmee uitschakelen.
- In Cisco Packet Tracer en in toetsopdrachten wordt het onderscheid soms nog bewust gevraagd.

## Bedrading

| Norm | Volgorde (pin 1 t/m 8) |
| --- | --- |
| T568B | wit-oranje, oranje, wit-groen, blauw, wit-blauw, groen, wit-bruin, bruin |
| T568A | wit-groen, groen, wit-oranje, blauw, wit-blauw, oranje, wit-bruin, bruin |

Gebruik in één gebouw overal dezelfde norm. Een kabel met aan beide kanten dezelfde norm is straight-through, met aan elke kant een andere norm is het een crossover.

## Controle achteraf

- Controleer na het aansluiten dat de link opkomt op de verwachte snelheid.
---
id: energy-efficient-ethernet-802-3az-problemen
title: Energy Efficient Ethernet (802.3az): energiebesparing en de storingen die het kan geven
category: netwerken
subcategory: Fysieke laag
description: Legt uit hoe Energy Efficient Ethernet links tijdelijk in een energiezuinige stand zet, welke problemen dat soms veroorzaakt (wegvallende links, Wake-on-LAN, vertraging) en hoe je het per poort of netwerkkaart uitzet.
kind: troubleshooting
platform: Windows, Linux, switches
difficulty: gemiddeld
tech: [Netwerken, Ethernet, Fysieke laag]
tags: [eee, energy-efficient-ethernet, 802-3az, green-ethernet, low-power-idle, linkverlies, wake-on-lan, netwerkkaart, switchpoort]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IEEE 802.3az | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Herkennen wanneer Energy Efficient Ethernet (EEE) de oorzaak is van een wispelturige verbinding.

## Werking

Als er geen verkeer is, gaat de link in **Low Power Idle**. Beide kanten spreken af dat ze tijdelijk minder energie gebruiken. Bij nieuw verkeer wordt de link in microseconden weer actief.

## Mogelijke problemen

- Links die kort wegvallen of niet opkomen, vooral bij combinaties van oudere netwerkkaarten en nieuwere switches.
- Wake-on-LAN werkt niet als de link in slaapstand gaat.
- Extra vertraging bij toepassingen die zeer gevoelig zijn voor timing (zoals sommige audio-over-IP- of tijdsynchronisatiesystemen).

## Uitschakelen

Windows (de naam van de eigenschap verschilt per stuurprogramma):

```powershell
Get-NetAdapterAdvancedProperty -Name "Ethernet" | Where-Object DisplayName -match "Energy|Green|EEE"
Set-NetAdapterAdvancedProperty -Name "Ethernet" -DisplayName "Energy Efficient Ethernet" -DisplayValue "Disabled"
```

Linux:

```bash
sudo ethtool --show-eee eth0
sudo ethtool --set-eee eth0 eee off
```

Op een Cisco-switch (als het platform het ondersteunt):

```text
interface GigabitEthernet1/0/5
 no power efficient-ethernet
```

## Aanpak

Zet EEE niet overal uit, maar alleen op de poort of kaart met problemen. Noteer dat in de documentatie.

## Controle achteraf

- Volg de logboeken van de switch en het apparaat een paar dagen: er mogen geen link-down-meldingen meer zijn.
---
id: ethernet-flow-control-pause-frames
title: Ethernet flow control (802.3x pause frames): wat het doet en waarom het vaak uit staat
category: netwerken
subcategory: Prestaties
description: Legt uit hoe pause frames een zender tijdelijk stilzetten, waarom dat in een campusnetwerk tot vertraging voor ander verkeer leidt, wat Priority Flow Control in opslagnetwerken anders doet en hoe je de instelling controleert.
kind: concept
platform: Linux, Windows, switches
difficulty: gevorderd
tech: [Netwerken, Ethernet, Prestaties, Opslag]
tags: [flow-control, pause-frame, 802-3x, pfc, 802-1qbb, head-of-line-blocking, ethtool, iscsi, prestaties]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IEEE 802.3 | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een link soms tijdelijk helemaal stilvalt, en of flow control aan of uit moet.

## Werking

Als de ontvanger het niet bijhoudt, stuurt hij een **pause frame**. De zender stopt dan korte tijd met **al** het verkeer op die link.

## Het probleem

Al het verkeer stopt, ook verkeer dat geen probleem had. Op een uplink met veel gebruikers kan één trage ontvanger zo vertraging veroorzaken voor iedereen (head-of-line blocking). TCP regelt de snelheid zelf al, dus flow control voegt daar weinig toe.

In de meeste campus- en kantoornetwerken staat flow control daarom uit.

## Priority Flow Control (PFC)

In opslag- en datacenternetwerken (bijvoorbeeld voor RoCE) wordt **PFC (802.1Qbb)** gebruikt. Die pauzeert alleen één prioriteitsklasse, zodat ander verkeer doorgaat. Volg daar de aanbevelingen van de leverancier van de opslag.

## Controleren

Linux:

```bash
sudo ethtool -a eth0
sudo ethtool -S eth0 | grep -i pause
```

Cisco:

```text
show flowcontrol interface GigabitEthernet1/0/1
```

Snel oplopende tellers voor ontvangen pause frames wijzen op een apparaat dat het niet bijhoudt.

## Controle achteraf

- Na het uitzetten: volg de doorvoer en de interfacefouten. Pakketverlies dat daarna optreedt, wordt door TCP opgevangen; aanhoudend verlies wijst op een capaciteitsprobleem.
---
id: multigig-nbase-t-wifi6-access-points
title: Multi-gigabit Ethernet (2,5 en 5 Gbit/s) voor Wi-Fi 6/7-access points
category: netwerken
subcategory: Bekabeling en Ethernet
description: Legt uit wat 2.5GBASE-T en 5GBASE-T zijn, waarom snelle access points meer dan 1 Gbit/s nodig kunnen hebben over bestaande koperbekabeling, en waar je op let bij switches, kabels en PoE.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Ethernet, Wi-Fi, PoE]
tags: [multigig, nbase-t, 2-5gbase-t, 5gbase-t, 802-3bz, wifi-6, wifi-7, access-point, poe]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IEEE 802.3bz | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bepalen of nieuwe access points een snellere switchpoort nodig hebben, zonder dat de bekabeling vervangen moet worden.

## Wat het is

IEEE 802.3bz definieert **2.5GBASE-T** en **5GBASE-T**. Die snelheden werken over bestaande koperkabels, meestal tot 100 meter over Cat5e (2,5 Gbit/s) en Cat6 (5 Gbit/s), afhankelijk van de kwaliteit van de installatie.

## Waarom nodig

Een Wi-Fi 6/6E- of Wi-Fi 7-access point met meerdere radio's kan bij veel gelijktijdige gebruikers meer dan 1 Gbit/s verwerken. Op een gigabitpoort wordt de uplink dan de bottleneck.

## Waar je op let

- **Switch:** poorten met multigig-ondersteuning; niet elke 10GBASE-T-poort ondersteunt automatisch 2,5 en 5 Gbit/s.
- **PoE:** snelle access points hebben vaak PoE+ (802.3at) of PoE++ (802.3bt) nodig. Controleer het totale PoE-budget.
- **Kabel:** oude of slecht afgemonteerde kabels vallen terug naar 1 Gbit/s. Test verdachte kabels.
- **Kosten:** voor een access point met weinig gebruikers is 1 Gbit/s meestal genoeg.

## Controle achteraf

```text
show interfaces GigabitEthernet1/0/10 status
```

- Controleer dat de poort op de verwachte snelheid (2500 of 5000) staat en dat het access point voldoende PoE krijgt.
---
id: sfp-sfp-plus-qsfp-dac-kiezen
title: SFP, SFP+, SFP28, QSFP en DAC-kabels: de juiste module kiezen
category: netwerken
subcategory: Fysieke laag
description: Een overzicht van gangbare insteekmodules en kabels voor switchuplinks, met snelheden, typische afstanden voor multimode en singlemode, DAC- en AOC-kabels en aandachtspunten voor compatibiliteit.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Glasvezel, Ethernet, Datacenter]
tags: [sfp, sfp-plus, sfp28, qsfp, dac, aoc, sr, lr, transceiver]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IEEE 802.3 | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een nieuwe uplink tussen switches of naar een server de juiste module en kabel bestellen.

## Vormen en snelheden

| Vorm | Snelheid |
| --- | --- |
| SFP | 1 Gbit/s |
| SFP+ | 10 Gbit/s |
| SFP28 | 25 Gbit/s |
| QSFP+ | 40 Gbit/s |
| QSFP28 | 100 Gbit/s |

Een SFP+-poort accepteert vaak ook een SFP-module (1 Gbit/s), maar niet altijd andersom.

## Veelgebruikte typen

| Type | Medium | Typische afstand |
| --- | --- | --- |
| SR (short range) | Multimode glas (OM3/OM4) | Enkele honderden meters (10G SR op OM3 circa 300 m) |
| LR (long range) | Singlemode glas (OS2) | Circa 10 km |
| 10GBASE-T | Koper (RJ45) | Tot 30 m (module) of 100 m (vaste poort) |
| DAC | Koperen twinaxkabel met vaste modules | Een paar meter, binnen dezelfde of naastgelegen kast |
| AOC | Actieve optische kabel met vaste modules | Tientallen meters |

## Aandachtspunten

- Beide kanten moeten hetzelfde type gebruiken (SR met SR, LR met LR) en de juiste glasvezelsoort.
- Sommige fabrikanten accepteren alleen modules met hun eigen codering. Controleer de compatibiliteit voor je bestelt.
- DAC is goedkoop en zuinig voor korte afstanden, bijvoorbeeld server naar top-of-rack-switch.
- Modules met DOM/DDM laten optische waarden zien, handig bij storingen.

## Controle achteraf

```text
show interfaces transceiver detail
```

- Controleer dat zend- en ontvangstvermogen binnen de grenswaarden liggen.
