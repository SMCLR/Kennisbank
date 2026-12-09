---
id: windows-netwerkstack-resetten-winsock-ip-flushdns
title: Windows-netwerkstack resetten met Winsock, IP-reset en DNS-cache leegmaken
category: netwerken
subcategory: Troubleshooting
description: Laat zien wanneer en hoe je de Windows-netwerkstack reset met netsh winsock, netsh int ip en ipconfig, en welke gevolgen dat heeft.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Netwerken, Windows, TCP/IP, DNS]
tags: [winsock, netsh, flushdns, ipconfig, netwerkreset, troubleshooting, dns-cache, tcp-ip-stack, herstart]
wp: [B1-K2-W1, P2-K2-W1]
related: [ping-tracert-pathping-traceroute, windows-hosts-bestand-beheren, dhcp-dora, change-verificatie-na-netwerkwijziging-checklist]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows-pc die wel een IP-adres heeft, maar geen websites of diensten bereikt, herstellen door de netwerkstack op een schone basis te zetten. Deze reset is een laatste stap: eerst moet je de oorzaak zoeken met ping, ipconfig en nslookup.

## Wanneer resetten

- Pings naar een IP-adres lukken, maar namen worden niet opgelost.
- Een VPN-client of antivirusfilter heeft een tussenlaag in de stack achtergelaten.
- Netwerkfouten verdwijnen pas na een reboot.

Een reset verwijdert configuratie die je mogelijk later nodig hebt. Noteer daarom eerst de huidige instellingen:

```powershell
ipconfig /all > C:\temp\ipconfig-voor-reset.txt
```

## Stappen

Voer de commando's uit in een beheerdersprompt, in deze volgorde:

```powershell
ipconfig /flushdns
ipconfig /release
ipconfig /renew
netsh winsock reset
netsh int ip reset C:\temp\resetlog.txt
```

- `ipconfig /flushdns` leegt de DNS-cache.
- `ipconfig /release` en `/renew` vragen een nieuw adres aan bij de DHCP-server.
- `netsh winsock reset` zet de Winsock-catalogus terug naar de standaard. Lagen die andere software eraan heeft toegevoegd, worden verwijderd.
- `netsh int ip reset` herstelt de IP-instellingen van de TCP/IP-stack. Het logbestand schrijft hij naar het opgegeven pad.

Start daarna de pc opnieuw op. Beide netsh-resets werken pas na een herstart.

## Controle achteraf

- Controleer met `ping 8.8.8.8` of het IP-verkeer weer loopt.
- Controleer met `nslookup www.example.com` of de naamresolutie werkt.
- Als er een VPN- of beveiligingsclient is die na de reset ontbreekt, installeer of herstel die opnieuw.
---
id: wake-on-lan-magic-packet-werking-inrichting
title: Wake-on-LAN: werking, magic packet en inrichting in het LAN
category: netwerken
subcategory: Beheer en beveiliging
description: Legt uit hoe een Wake-on-LAN magic packet werkt, wat de netwerkkaart en het BIOS nodig hebben en hoe je een apparaat op afstand inschakelt.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Ethernet, Broadcast, UDP]
tags: [wake-on-lan, wol, magic-packet, broadcast, udp-9, mac-adres, bios, netwerkkaart, energiebesparing]
wp: [B1-K1-W3, P2-K1-W2]
related: [ethernet-frame-mac-adres-oui, dhcp-dora, netwerkdocumentatie-bij-incident-snapshot]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een uitgeschakelde pc of server op afstand inschakelen zonder dat hij constant aan staat. De netwerkkaart luistert in een laag energieverbruik-stand naar één speciaal pakket: het magic packet.

## Werking

Een magic packet bestaat uit zes keer de byte `FF` gevolgd door het MAC-adres van het doelapparaat, zestien keer herhaald. Het pakket wordt meestal als UDP-broadcast naar poort 9 (of 7) gestuurd. Omdat het een broadcast is, moet de zender in hetzelfde subnet zitten, of het verkeer moet via een directed broadcast of een relay worden doorgegeven.

## Vereisten

1. **BIOS/UEFI:** zet de optie Wake on LAN of PCI-E wake aan.
2. **Netwerkkaart:** zet in Apparaatbeheer bij de eigenschappen de optie "Magic Packet" aan.
3. **Bedrading:** de kaart moet ook in de uitgeschakelde stand stroom krijgen, dus de netwerkverbinding moet actief blijven.
4. **Switch:** als de switch Energy Efficient Ethernet gebruikt, kan de link uitvallen. Schakel dat op die poort uit.

## Inschakelen vanaf een ander apparaat

```bash
sudo apt install wakeonlan
wakeonlan 00:1A:2B:3C:4D:5E
```

Op Windows kan dezelfde test met een PowerShell-script of een gratis tool, maar controleer eerst of de tool geen onbekende software installeert.

## Controle achteraf

- Gebruik `ping` of `arp -a` na enkele seconden om te zien of het apparaat bereikbaar is.
- Als het niet werkt, controleer het MAC-adres en of het pakket in hetzelfde subnet wordt verstuurd met een packet capture.
---
id: zero-trust-netwerk-concept
title: Zero trust in het netwerk: principes, segmentatie en praktische stappen
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt het zero trust-model uit voor netwerken: nooit impliciet vertrouwen, verificatie per verbinding en microsegmentatie, met concrete eerste stappen voor een MKB-netwerk.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Beveiliging, Segmentatie, Toegangscontrole]
tags: [zero-trust, microsegmentatie, least-privilege, verificatie, vlan, firewall, identiteit, perimeter, toegangsbeleid]
wp: [B1-K1-W1, P2-K2-W1, B1-K3-W1]
related: [wired-8021x-radius-toegangscontrole, firewall-zones-dmz-stateful-nat]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom het oude perimeter-model (binnen is vertrouwd, buiten is onvertrouwd) niet meer voldoende is, en welke principes zero trust daarvoor in de plaats zet.

## Kernprincipes

- **Nooit impliciet vertrouwen:** een apparaat of gebruiker is niet betrouwbaar omdat het op het kantoornetwerk zit.
- **Elke verbinding controleren:** identiteit, apparaatstatus en het doel worden bij elke toegang beoordeeld.
- **Least privilege:** een gebruiker krijgt alleen de toegang die hij nodig heeft, niet het hele subnet.
- **Aannemen dat er al iets mis is:** segmenteer zodat een gecompromitteerd apparaat niet vrij kan bewegen.

## Praktische eerste stappen

1. **Inventariseer** welke apparaten en diensten er zijn (zie de netwerkdocumentatie).
2. **Segmenteer** met VLAN's: gebruikers, servers, IoT en gasten gescheiden.
3. **Beperk verkeer tussen segmenten** met firewallregels die standaard blokkeren.
4. **Verifieer** toegang met 802.1X of VPN met multifactorauthenticatie.
5. **Log** toegang en controleer de logs op ongebruikelijk verkeer.

## Veelvoorkomende fout

Een grote platte VLAN met één firewall aan de rand is geen zero trust. Dan is het alleen een perimeter met een andere naam.

## Controle achteraf

- Test of een gebruiker in het kantoorsegment de serverset niet kan bereiken zonder dat die regel is toegestaan.
- Controleer in de firewall of de standaardregel blokkeert, en of de logs de geweigerde pakketten tonen.
