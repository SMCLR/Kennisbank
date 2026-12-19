---
id: ccna-notitie-wireless-configuration
title: Wireless Configuration (WLC-poorten, interfaces en WLAN's instellen)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe je een Wireless LAN Controller via de GUI instelt, welke poorten en interfaces een WLC heeft en hoe je WLAN's met WPA2-PSK, QoS en ACL's configureert.
kind: procedure
platform: Cisco WLC
version: CCNA 200-301
difficulty: gemiddeld
tech: [WLC, WLAN, CAPWAP, WPA2-PSK, DHCP option 43]
tags: [ccna, cursusnotities, wireless, WLC, WLAN, dynamic interface, WPA2, PSK, QoS, ACL, DHCP option 43]
wp: [B1-K2-W2]
related: [ccna-notitie-wireless-architectures, ccna-notitie-wireless-security, ccna-notitie-wireless-fundamentals, ccna-notitie-dhcp]
rights: Beheerdersrechten op de WLC
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

In deze labopdracht configureer je een Wireless LAN Controller (WLC) via de grafische webinterface. De bronnotities bestaan grotendeels uit schermafbeeldingen. Hieronder staat de volgorde van de stappen, aangevuld met de uitleg uit de notities.

## Topologie

- De lab-topologie bevat een Layer 3-switch (SW1), een WLC, lightweight AP's en draadloze clients.
- Er zijn twee WLAN's: een **INTERNAL** WLAN (VLAN 100) en een **GUEST** WLAN.
- Een interne pc in VLAN 100 bereikt zijn default gateway via de interne CAPWAP-tunnel.
- Een externe gast-pc wordt bereikt via de default gateway en via zowel de interne als de externe CAPWAP-tunnel.

```text
Verkeersstroom in het lab

Interne pc (VLAN 100) -> AP -> interne CAPWAP-tunnel -> WLC -> default gateway (SW1)
Gast-pc (extern)      -> AP -> externe CAPWAP-tunnel -> WLC -> default gateway (SW1)
```

## Layer 3-switch (SW1)

De configuratie van SW1 staat in de cursus als afbeelding, in twee delen. Belangrijk detail in deel 2 is **DHCP option 43**.

> [!INFO] Met DHCP option 43 vertelt de DHCP-server de lightweight AP's wat het IP-adres van de WLC is, zodat ze de WLC kunnen vinden en een CAPWAP-tunnel kunnen opzetten.

## WLC instellen voor GUI-toegang

- Bij de eerste start doorloop je de installatiewizard via de console, zodat daarna de GUI-configuratie mogelijk is.
- In de wizard kiest de cursusdocent **Frankrijk** als landcode. Dat heeft te maken met het regulatory domain van de apparatuur.
- Daarna open je de WLC-GUI in een browser en log je in.

## WLC-poorten

WLC-**poorten** zijn de fysieke poorten waar kabels op aansluiten. WLC-**interfaces** zijn de logische interfaces binnen de WLC (vergelijkbaar met SVI's op een switch).

| Poort | Functie |
|---|---|
| Service port | Dedicated management-poort voor out-of-band management. Moet op een access-poort van een switch, want ze ondersteunt maar één VLAN. Bruikbaar om verbinding te maken tijdens het opstarten, systeemherstel enzovoort |
| Distribution system port | Standaard netwerkpoorten naar het Distribution System (bekabelde netwerk) voor dataverkeer. Meestal verbonden met trunk-poorten van een switch. Bij meerdere distribution-poorten kunnen ze een LAG vormen |
| Console port | Standaard consolepoort, RJ45 of USB |
| Redundancy port | Verbindt met een andere WLC om een high availability (HA)-paar te vormen |

## WLC-interfaces

- **Management interface**: voor managementverkeer zoals Telnet, SSH, HTTP, HTTPS, RADIUS-authenticatie, NTP en syslog. CAPWAP-tunnels worden ook van en naar de management interface van de WLC opgezet.
- **Redundancy management interface**: als twee WLC's via hun redundancy-poorten zijn verbonden, is de ene WLC "active" en de andere "standby". Via deze interface kun je de standby-WLC beheren.
- **Virtual interface**: wordt gebruikt bij communicatie met draadloze clients, bijvoorbeeld om DHCP-verzoeken door te sturen en client web authentication uit te voeren.
- **Service port interface**: als de service port wordt gebruikt, is deze interface eraan gekoppeld voor out-of-band management.
- **Dynamic interface**: wordt gebruikt om een WLAN aan een VLAN te koppelen. Verkeer van het "INTERNAL"-WLAN gaat bijvoorbeeld het bekabelde netwerk op via de "INTERNAL" dynamic interface van de WLC.

## Dynamic interfaces aanmaken

1. Ga naar de interfaces en klik op **New**.
2. Vul de naam en het VLAN-ID van de interface in en klik op **Apply**.
3. Vul de details in (IP-adres, netmask, gateway enzovoort) en klik op **Apply**.
4. De INTERNAL-interface is nu aangemaakt.
5. Herhaal de stappen voor de GUEST-interface.

## WLAN's configureren

Zodra alle interfaces bestaan, begin je met de WLAN-configuratie.

### INTERNAL-WLAN

1. Maak het WLAN aan en open de instellingen. De interface staat standaard op "management" en moet worden gewijzigd naar "INTERNAL".
2. Wijzig bij Security de instelling van [WPA2] naar [WPA2 PSK]. Vink onderaan het PSK-vakje **Enable** aan.
3. Zet het PSK-formaat op **ASCII** en voer een wachtwoord in van minstens 8 tekens.
4. Zet de status op enabled en pas toe.

### Web-redirectopties (Layer 3-beveiliging)

- **Web authentication**: nadat de draadloze client een IP-adres heeft gekregen en een webpagina probeert te openen, moet hij een gebruikersnaam en wachtwoord invoeren.
- **Web passthrough**: vergelijkbaar, maar zonder gebruikersnaam of wachtwoord. Er verschijnt een waarschuwing of verklaring waarmee de client akkoord gaat om toegang tot internet te krijgen.
- **Conditional web redirect** en **splash page web redirect** lijken hierop, maar vereisen aanvullend 802.1X Layer 2-authenticatie.

### QoS

- De standaard QoS-instelling is **Silver** (best effort).
- Wijzig dit afhankelijk van de verkeersklasse die door het WLAN wordt verstuurd.

### Geavanceerde instellingen

De cursus toont de geavanceerde WLAN-instellingen als afbeeldingen. Hier laat je meestal de standaardwaarden staan.

### GUEST-WLAN

1. Maak een nieuw WLAN aan voor GUEST.
2. Zet de status op **Enabled** en de interface group op **GUEST**.
3. Wijzig het security policy naar [WPA2][Auth(PSK)].

Controleer onder **Monitoring** of de wijzigingen zijn doorgevoerd. Het aantal clients is nu 0 en verandert zodra clients met de WLAN's verbinden. Via het tabblad **Clients** aan de linkerkant zie je de lijst met verbonden clients.

## Extra WLC-functies

- Het tabblad **Wireless** toont een lijst van de AP's in het netwerk. Klik je op een AP, dan zie je informatie en configuratie-opties voor die AP.
- Het tabblad **Management** bepaalt hoe je de WLC kunt beheren. Via **Mgmt Via Wireless** stel je in of management via wifi is toegestaan.
- Het tabblad **Security** laat je ACL's aanmaken:
  1. Geef de ACL een naam en kies voor welk soort IP-adres (IPv4/IPv6) hij is.
  2. Klik op **Add New Rule** om de regels op te geven (welk verkeer mag passeren).
  3. Pas de ACL toe, net zoals je een ACL op een routerinterface toepast: kies **CPU ACL** in het linkermenu, selecteer de nieuwe ACL in de keuzelijst en klik op **Apply**.

## Onthoud

- WLC-poorten zijn fysiek (service, distribution system, console, redundancy). Interfaces zijn logisch (management, redundancy management, virtual, service port, dynamic).
- Een dynamic interface koppelt een WLAN aan een VLAN.
- DHCP option 43 vertelt de AP's het IP-adres van de WLC.
- Voor een WPA2-PSK-WLAN: security op WPA2 PSK, PSK enabled, formaat ASCII, wachtwoord van minimaal 8 tekens.
- Web authentication vraagt gebruikersnaam en wachtwoord. Web passthrough vraagt alleen akkoord.
- De standaard QoS-klasse is Silver (best effort).
- ACL's op de WLC maak je onder Security en pas je toe via CPU ACL.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 58: Draadloze configuratie, uitleg](https://www.youtube.com/watch?v=r9o6GFI87go)
- [Dag 58: lab, wireless LAN](https://www.youtube.com/watch?v=Il8ev78fcqw)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
