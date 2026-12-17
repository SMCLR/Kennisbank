---
id: studievertraging-oefenen-tftp-backup
title: Onderwerp 37 oefenen (TFTP & back-up): configuratie opslaan, back-uppen en herstellen in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beheer
description: Leer in simpele taal hoe je een Cisco-configuratie opslaat in NVRAM, een kopie bewaart op een TFTP-server, een apparaat leegmaakt en je back-up terugzet.
kind: procedure
platform: Cisco IOS op routers, switches en Packet Tracer
version: Cisco IOS 15.x en Packet Tracer
difficulty: beginner
tech: [TFTP, NVRAM, Cisco IOS, Back-up, Packet Tracer]
tags: [tftp, backup, back-up, running-config, startup-config, show startup-config, erase startup-config, reload, nvram, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-configuratie-opslaan-back-uppen, cisco-config-merge-copy-running, cisco-factory-reset-write-erase]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je hard werkt aan een werkstuk voor school. Zolang het alleen openstaat op je scherm en je niet op *Opslaan* klikt, ben je alles kwijt als de stroom uitvalt. Klik je op *Opslaan*, dan staat je huiswerk op je laptop. Maar gaat je laptop kapot, dan redt alleen een extra kopie op een USB-stick of in de cloud je werk.

Op een Cisco-router of switch werkt dit precies zo. Alles wat je intikt staat eerst alleen in het werkgeheugen: de **running-config**. Na een herstart is dat weg. Met `copy running-config startup-config` klik je op *Opslaan*: de instellingen gaan naar het vaste geheugen (**NVRAM**).

Wil je een reservekopie buiten het apparaat bewaren, dan stuur je het bestand naar een **TFTP-server**. Maak je de router daarna leeg of gaat hij stuk, dan haal je die kopie zo weer terug.

> [!INFO] TFTP (*Trivial File Transfer Protocol*) is heel simpel en gebruikt geen wachtwoord of versleuteling. Prima voor een oefenlab in Packet Tracer, maar in een echt netwerk gebruik je liever SCP of SFTP.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **Running-config** | Je openstaande huiswerk in RAM: alle instellingen die **nu** actief zijn. Na een herstart is dit leeg. |
| **Startup-config** | Je opgeslagen huiswerk in NVRAM. Dit bestand laadt de router automatisch bij het opstarten. |
| **NVRAM** | Het vaste geheugen van een Cisco-apparaat waarin de `startup-config` bewaard blijft zonder stroom. |
| **TFTP-server** | Een simpele bestandsserver in het netwerk voor het opslaan (back-up) en ophalen (herstel) van configuraties. |
| **Merge (samenvoegen)** | Bij `copy tftp: running-config` worden regels uit de back-up toegevoegd aan wat er al draait; oude extra regels verdwijnen niet vanzelf. |
| **Erase & Reload** | De `startup-config` wissen (`erase startup-config`) en opnieuw opstarten (`reload`) voor een schone start. |

> [!TIP] Wil je meer achtergrond over back-ups in de praktijk? Kijk dan ook bij [Configuratie opslaan en back-uppen](cisco-configuratie-opslaan-back-uppen).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en bouw deze kleine topologie:

- Zet één **2911-router** neer (**R1**) en één **Server-PT** (**TFTP-SRV**).
- Verbind `GigabitEthernet0/0` van **R1** met `FastEthernet0` van **TFTP-SRV** via een **Copper Cross-Over** kabel (of automatische kabel).

| Apparaat | Poort | IP-adres | Subnetmasker | Rol |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | Router om te back-uppen |
| **TFTP-SRV** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | Server met TFTP aan |

Stel op **TFTP-SRV** via *Desktop → IP Configuration* het IP-adres `192.168.10.10` (masker `255.255.255.0`, gateway `192.168.10.1`) in. Controleer onder *Services → TFTP* of de service op **On** staat.

### Oefening 1: Instellen, opslaan en controleren

We geven R1 een naam, banner en IP-adres, testen de verbinding en slaan alles op in NVRAM.

**Stap 1: Configureer R1**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# banner motd #Alleen voor beheerders - Lab 37#
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Test de verbinding met de TFTP-server**

```cisco safe
R1# ping 192.168.10.10
```

De eerste ping mag een puntje (`.`) zijn voor ARP; de rest moet uitroeptekens (`!!!!`) geven.

**Stap 3: Sla op in NVRAM en controleer**

```cisco change
R1# copy running-config startup-config
```

Druk op **Enter** om `[startup-config]` te bevestigen. Bekijk daarna de opgeslagen configuratie:

```cisco safe
R1# show startup-config
```

Je ziet `hostname R1`, je banner en het IP-adres staan. Je werk staat nu veilig op de router zelf.

***

### Oefening 2: Back-up maken op de TFTP-server

Nu bewaren we een kopie buiten de router op **TFTP-SRV**.

**Stap 1: Stuur de running-config naar TFTP**

```cisco change
R1# copy running-config tftp:
```

Vul het IP-adres van de server en een duidelijke bestandsnaam (`R1-backup.cfg`) in:

```text output
Address or name of remote host []? 192.168.10.10
Destination filename [R1-confg]? R1-backup.cfg

Writing running-config....!!
[OK - 742 bytes]

742 bytes copied in 0.015 secs (49466 bytes/sec)
```

**Stap 2: Controleer op de server**

Open **TFTP-SRV** en ga naar *Services → TFTP*. Scroll naar beneden in de bestandenlijst: daar staat nu `R1-backup.cfg`.

***

### Oefening 3: Leegmaken en je back-up terugzetten

Nu wissen we R1 helemaal en zetten we onze reservekopie terug vanaf de TFTP-server.

**Stap 1: Wis de startup-config en herstart**

```cisco danger
R1# erase startup-config
R1# reload
```

> [!LET OP] Bevestig `erase startup-config` met **Enter**. Vraagt Packet Tracer bij `reload`: `System configuration has been modified. Save? [yes/no]:`? Typ dan **no**, anders sla je de oude configuratie per ongeluk weer op!

Typ na het herstarten **no** bij `initial configuration dialog`. De prompt heet weer `Router>` en `show startup-config` meldt `startup-config is not present`.

**Stap 2: Maak het netwerk weer bereikbaar**

Een lege router kan de TFTP-server niet bereiken. Geef `GigabitEthernet0/0` eerst zijn IP-adres terug:

```cisco change
Router> enable
Router# configure terminal
Router(config)# interface gigabitethernet0/0
Router(config-if)# ip address 192.168.10.1 255.255.255.0
Router(config-if)# no shutdown
Router(config-if)# end
```

**Stap 3: Haal de back-up terug en sla opnieuw op**

```cisco change
Router# copy tftp: running-config
```

```text output
Address or name of remote host []? 192.168.10.10
Source filename []? R1-backup.cfg
Destination filename [running-config]? 

Accessing tftp://192.168.10.10/R1-backup.cfg....
Loading R1-backup.cfg from 192.168.10.10: !
[OK - 742 bytes]
```

Je prompt springt direct terug naar `R1#`! Sla de herstelde configuratie daarna meteen op in NVRAM:

```cisco change
R1# copy running-config startup-config
```

> [!LET OP] `copy tftp: running-config` voegt regels samen (**merge**). Controleer na herstel altijd met `show ip interface brief` of alle poorten echt op `up / up` staan.

## Mini-fout-experiment: Vergeten op te slaan

Probeer dit eens op R1 om het verschil tussen RAM en NVRAM zelf te zien:

```cisco change
R1# configure terminal
R1(config)# hostname R1-VERGETEN
R1-VERGETEN(config)# end
```

Geef nu direct `reload` (zonder eerst op te slaan) en typ **no** bij `Save? [yes/no]:`. Na het herstarten heet de router weer gewoon `R1>`. Alles wat je niet opslaat naar `startup-config` ben je bij een herstart kwijt.

## Kleine testvragen (check of je het snapt)

Beantwoord deze 4 vragen eerst uit je hoofd.

1. Welk commando slaat je huidige instellingen op in NVRAM?
2. Met welk commando bekijk je wat de router bij de volgende herstart gaat laden?
3. Na `erase startup-config` en `reload` vraagt de router `Save? [yes/no]:`. Wat antwoord je voor een schone router?
4. Waarom moet je na een reset eerst een IP-adres instellen voordat `copy tftp: running-config` werkt?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | `copy running-config startup-config` (kopieert RAM naar NVRAM). |
| **Vraag 2** | `show startup-config`. |
| **Vraag 3** | **no**, anders schrijf je de nog actieve `running-config` weer terug naar NVRAM. |
| **Vraag 4** | Zonder IP-adres en `no shutdown` kan de router de TFTP-server niet bereiken. |

## Wat doe je als het niet werkt?

Zie je bij TFTP alleen puntjes (`.....`) en `%Error opening tftp://... (Timed out)`? Loop deze top 3 fouten langs:

1. **Geen verbinding tussen router en server.** Test eerst met `ping 192.168.10.10`. Werkt dat niet, check dan met `show ip interface brief` of `GigabitEthernet0/0` een IP-adres heeft en `up / up` is (`no shutdown` vergeten?).
2. **TFTP-service staat uit.** Controleer op **TFTP-SRV** onder *Services → TFTP* of het bolletje op **On** staat.
3. **Typfout in de bestandsnaam.** Kijk op de server exact hoe het bestand heet; `R1-backup.cfg` is iets anders dan `r1-backup.cfg`.

> [!TIP] Oefen je op een **switch**? Zet het IP-adres dan op `interface vlan 1` (plus `no shutdown`) in plaats van op een gewone switchpoort.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan het verschil uitleggen tussen `running-config` (RAM) en `startup-config` (NVRAM).
- [ ] Ik kan opslaan met `copy running-config startup-config` en controleren met `show startup-config`.
- [ ] Ik heb een back-up gemaakt met `copy running-config tftp:` en teruggezien op de server.
- [ ] Ik weet hoe `erase startup-config` + `reload` werkt (en waarom je `no` zegt op *Save?*).
- [ ] Ik heb de back-up succesvol hersteld met `copy tftp: running-config`.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang: [Configuratie opslaan en back-uppen](cisco-configuratie-opslaan-back-uppen)
- Meer over mergen: [Configuratie samenvoegen](cisco-config-merge-copy-running)
- Meer over resetten: [Fabrieksreset met write erase](cisco-factory-reset-write-erase)
