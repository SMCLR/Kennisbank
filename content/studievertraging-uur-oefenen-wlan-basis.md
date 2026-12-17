---
id: studievertraging-oefenen-wlan-basis
title: Onderwerp 50 oefenen (WLAN basis): Wi-Fi, SSID, WPA2 en kanalen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Draadloos
description: Leer in simpele taal hoe een draadloos netwerk (WLAN) werkt in Packet Tracer met Access Point-PT, SSID, WPA2-PSK, kanalen 1/6/11 en IP via DHCP.
kind: procedure
platform: Cisco Packet Tracer (Access Point-PT, 2911-router, 2960-switch en laptop)
version: IEEE 802.11 (2,4 GHz) en Cisco IOS 15.x in Packet Tracer
difficulty: beginner
tech: [WLAN, Wi-Fi, Access Point, SSID, WPA2-PSK, DHCP, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, wlan, wifi, ssid, wpa2-psk, kanalen, access point, dhcp, draadloos, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-wlan-wlc-capwap-en-beveiliging, studievertraging-oefenen-dhcp, netwerk-wifi-wpa3-sae-owe-open-netwerken]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een grote gymzaal voor met een **omroeper met een eigen frequentie**. Via zijn zender roept hij steeds zijn naam om, zoals *"School-WiFi"*. Elke laptop of telefoon met een ontvanger hoort die naam en kan afstemmen op die frequentie.

Een **Access Point (AP)** is precies zo'n omroeper. Het AP zit met een netwerkkabel vast aan de switch en vertaalt het bedrade netwerk naar radiogolven. Zo ontstaat een **WLAN (Wireless Local Area Network)**, oftewel Wi-Fi.

Je wilt natuurlijk niet dat de hele buurt meeluistert. Daarom spreken het AP en jouw laptop een gedeeld wachtwoord af: **WPA2-PSK**. Zonder dat wachtwoord kom je niet binnen en blijft je verkeer versleuteld.

Staan er twee omroepers vlak naast elkaar op bijna dezelfde frequentie? Dan praten ze door elkaar heen. Op 2,4 GHz kies je daarom alleen **kanalen 1, 6 en 11**: de enige drie kanalen die elkaar niet overlappen. Zodra jouw laptop draadloos verbonden is, geeft de **DHCP-server** hem vanzelf een IP-adres.

> [!INFO] Een Access Point is **geen** router en deelt zelf geen IP-adressen uit. Hij geeft verkeer door naar de switch; de router of DHCP-server daarachter deelt het IP-adres uit.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **WLAN** | Een draadloos lokaal netwerk (Wi-Fi) dat werkt via radiogolven in plaats van kabels. |
| **Access Point (AP)** | Het zendkastje aan plafond of muur dat draadloze apparaten koppelt aan het bedrade netwerk. |
| **SSID** | De naam van het Wi-Fi-netwerk (bijv. `LAB-WIFI`). Hoofdletters tellen mee. |
| **WPA2-PSK** | Beveiliging met één gedeeld wachtwoord (Pre-Shared Key) en versleuteling (AES). |
| **Kanalen 1, 6 en 11** | De drie niet-overlappende frequenties op 2,4 GHz, zodat AP's elkaar niet storen. |
| **DHCP** | De automatische adres-uitdeler voor IP-adres, subnetmasker en default gateway. |

> [!TIP] Wil je eerst opfrissen hoe een DHCP-server op een Cisco-router werkt? Kijk dan bij [DHCP oefenen](studievertraging-oefenen-dhcp).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats deze vier apparaten:

- **R1** (2911-router), **SW1** (2960-switch), **AP1** (`Access Point-PT` onder *Wireless Devices*) en **Laptop1** (gewone Laptop).
- Verbind `R1` (`GigabitEthernet0/0`) met `SW1` (`GigabitEthernet0/1`) en `SW1` (`FastEthernet0/1`) met `AP1` (`Port 0`). `Laptop1` krijgt geen kabel.

**IP-plan:**

| Apparaat | Interface | IP-adres / Bereik | Subnetmasker | Rol |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.50.1` | `255.255.255.0` | Gateway en DHCP-server |
| **SW1** | Standaard VLAN 1 | Geen nodig | - | Layer 2 switch |
| **AP1** | Port 0 / Port 1 | Geen nodig | - | SSID `LAB-WIFI`, kanaal 1 |
| **Laptop1** | Wireless0 | DHCP (`192.168.50.11` - `.254`) | `255.255.255.0` | Gateway `192.168.50.1` |

### Oefening 1: Gateway en DHCP-server instellen op R1

Eerst zorgen we dat **R1** bereikbaar is als gateway en automatisch IP-adressen uitdeelt.

**Stap 1: Stel het IP-adres en de DHCP-pool in op R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.50.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ip dhcp excluded-address 192.168.50.1 192.168.50.10
R1(config)# ip dhcp pool WLAN-LAB
R1(dhcp-config)# network 192.168.50.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.50.1
R1(dhcp-config)# dns-server 8.8.8.8
R1(dhcp-config)# end
```

**Stap 2: Controleer de interface en de DHCP-pool**

```cisco safe
R1# show ip interface brief
R1# show ip dhcp pool
```

Je ziet bij `show ip dhcp pool` dat de pool klaarstaat met 10 gereserveerde adressen:

```text output
Pool WLAN-LAB :
 Utilization mark (high/low)    : 100 / 0
 Total addresses                : 254
 Leased addresses               : 0
 Excluded addresses             : 10
 Current index        IP address range                    Leased/Excluded/Total
 192.168.50.1         192.168.50.1     - 192.168.50.254    0    / 10      / 254
```

***

### Oefening 2: Access Point-PT instellen en Laptop1 verbinden

> [!LET OP] De `Access Point-PT` in Packet Tracer heeft geen IOS-CLI. Je stelt hem in via het tabblad **Config**. Zakelijke Cisco-AP's beheer je in het echt meestal via een Wireless LAN Controller (WLC).

**Stap 1: Stel AP1 in (SSID, kanaal 1 en WPA2-PSK)**

1. Klik op **AP1 -> Config -> Port 1** (de draadloze radio).
2. Zet **Port Status** op **On**, vul bij **SSID** `LAB-WIFI` in en kies **Channel** `1`.
3. Kies bij **Authentication** voor **WPA2-PSK**, vul `WelkomLab50!` in bij **PSK Pass Phrase** en laat **Encryption Type** op **AES** staan.

**Stap 2: Plaats een Wi-Fi-kaart in Laptop1**

1. Klik op **Laptop1 -> Physical** en zet de laptop **uit** met de aan/uit-knop.
2. Sleep de vaste kaart (`PT-LAPTOP-NM-1CFE`) uit het slot naar links.
3. Sleep de draadloze kaart **`WPC300N`** in het lege slot en zet de laptop weer **aan**.

**Stap 3: Verbind Laptop1 en test DHCP**

1. Ga naar **Desktop -> PC Wireless -> Connect**, klik op **Refresh**, kies `LAB-WIFI` en verbind met wachtwoord `WelkomLab50!`.
2. Zodra de gestippelde Wi-Fi-lijn verschijnt, open je **Desktop -> Command Prompt** en test je het adres:

```cmd safe
ipconfig
ping 192.168.50.1
```

Je krijgt nu via DHCP het eerste vrije adres (`192.168.50.11`) en antwoord van R1:

```text output
   IPv4 Address....................: 192.168.50.11
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 192.168.50.1
```

**Stap 4: Controleer de DHCP-uitgifte op R1**

```cisco safe
R1# show ip dhcp binding
```

```text output
IP address       Client-ID/              Lease expiration        Type
                 Hardware address
192.168.50.11    0001.6421.4A11           --                     Automatic
```

***

### Oefening 3: Kanalen 1, 6 en 11 + mini-fout-experiment

Plaats een tweede **Access Point-PT** (**AP2**) en sluit `Port 0` aan op `SW1` (`FastEthernet0/2`).

1. Open **AP2 -> Config -> Port 1**.
2. Vul dezelfde **SSID** (`LAB-WIFI`) en hetzelfde **WPA2-PSK**-wachtwoord (`WelkomLab50!`) in.
3. Kies **Channel** `6` (en voor een derde AP kies je `11`). Zo storen de omroepers elkaar niet.

> [!LET OP] Packet Tracer simuleert radiostoring tussen overlappende kanalen (zoals 1 en 2) niet volledig. In het echt zakt je Wi-Fi-snelheid dan direct in, dus gebruik altijd het 1-6-11-plan.

**Mini-fout-experiment: expres een fout wachtwoord instellen**

1. Open op **Laptop1** **Config -> Wireless0** en verander één teken in de *PSK Pass Phrase* (bijv. `WelkomLab50?`).
2. De gestippelde Wi-Fi-lijn verdwijnt direct.
3. Klik bij **Desktop -> IP Configuration** even op *Static* en weer op *DHCP*. Omdat de laptop niet verbonden is, mislukt DHCP en krijgt hij een **APIPA-adres** (`169.254.x.x`).
4. Herstel het wachtwoord naar `WelkomLab50!` en test opnieuw met `ipconfig` en `ping 192.168.50.1`.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Welke drie kanalen gebruik je op 2,4 GHz zodat naburige AP's elkaar niet overlappen?
2. Waarom kreeg Laptop1 een `169.254.x.x`-adres toen het WPA2-PSK-wachtwoord fout was?
3. AP1 heeft SSID `Kantoor` en een laptop typt `kantoor`. Waarom lukt verbinden niet?
4. Moet je een IP-adres op `Access Point-PT` instellen om DHCP voor laptops te laten werken?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Kanalen 1, 6 en 11**. Tussenliggende kanalen overlappen en veroorzaken storing. |
| **Vraag 2** | Zonder geldig wachtwoord is er geen Wi-Fi-verbinding. De laptop bereikt R1 niet en kiest zelf een APIPA-adres (`169.254.x.x`). |
| **Vraag 3** | Een SSID is **hoofdlettergevoelig**. `Kantoor` en `kantoor` zijn twee verschillende namen. |
| **Vraag 4** | **Nee.** Het AP werkt op Layer 2 als brug en geeft DHCP-verkeer gewoon door aan R1. |

## Wat doe je als het niet werkt?

Loop deze top 3 beginnersfouten langs als Wi-Fi of DHCP niet werkt:

1. **Verkeerde netwerkkaart of laptop nog uit.** Zit `WPC300N` echt in Laptop1 en staat de aan/uit-knop weer aan?
2. **Typfout in SSID, wachtwoord of beveiliging.** Controleer op `AP1 -> Config -> Port 1` of **SSID**, **WPA2-PSK**, **AES** en het wachtwoord exact gelijk zijn aan die op Laptop1.
3. **Wel Wi-Fi, maar toch `169.254.x.x`.** Dan bereikt de laptop R1 niet. Check op R1 met `show ip interface brief` of `GigabitEthernet0/0` op `up / up` staat en controleer alle kabels.

> [!TIP] Blijft het bolletje op SW1 oranje na het aansluiten van AP1? Klik onderaan in Packet Tracer op **Fast Forward Time** tot het bolletje groen is.

## Aftekenlijst (klaar met Onderwerp 50?)

- [ ] Ik kan uitleggen wat een **Access Point**, **SSID** en **WPA2-PSK** doen.
- [ ] Ik weet waarom ik op 2,4 GHz de **kanalen 1, 6 en 11** gebruik.
- [ ] Ik heb een `WPC300N`-kaart in Laptop1 geplaatst en verbonden met `Access Point-PT`.
- [ ] Ik heb via **DHCP** een IP-adres gekregen en kunnen pingen naar `192.168.50.1`.
- [ ] Ik heb het mini-fout-experiment gedaan en herken een wachtwoordfout en een APIPA-adres (`169.254.x.x`).

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over zakelijke Wi-Fi: [WLAN, WLC, CAPWAP en beveiliging (uitgebreid)](cisco-wlan-wlc-capwap-en-beveiliging)
- DHCP nog eens oefenen: [DHCP oefenen](studievertraging-oefenen-dhcp)
