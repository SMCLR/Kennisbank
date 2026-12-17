---
id: studievertraging-oefenen-ios-bestanden
title: Onderwerp 41 oefenen (IOS-bestanden): geheugen, flash en config-register in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beheer
description: Leer in simpele taal het verschil tussen RAM, NVRAM, flash en ROM, hoe je met dir, show flash:, show version, copy en delete flash:vlan.dat werkt en wat het config-register doet.
kind: procedure
platform: Cisco IOS op routers (2911), Catalyst-switches (2960) en Packet Tracer
version: Cisco IOS 15.x
difficulty: beginner
tech: [Cisco IOS, Flash, NVRAM, RAM, ROM, TFTP, Packet Tracer]
tags: [ios-bestanden, flash, nvram, ram, rom, config-register, vlan.dat, copy, dir, show version, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-bestandssystemen-verify-md5, cisco-configuratie-opslaan-back-uppen, cisco-config-register-uitleg, cisco-show-version-uitvoer-lezen, cisco-factory-reset-write-erase]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een Cisco-router of switch voor als een **werkplaats met vier kasten en laden**. Elk ding heeft zijn eigen plek, en niet elke lade blijft vol als de stroom uitvalt.

- **RAM** is je **werkbank**. Alles waar je nu mee werkt, ligt hier open: de actieve instellingen (`running-config`), de routetabel en de MAC-tabel. Valt de stroom uit? Dan is de werkbank meteen leeg.
- **NVRAM** is een **kleine bureaulade**. Hier bewaar je je opgeslagen instellingen (`startup-config`). Zonder stroom blijft deze lade gewoon vol.
- **Flash** is de **grote archiefkast** (zoals een SSD). Hier staat Cisco IOS zelf (het `.bin`-bestand) en op switches ook `vlan.dat` met je VLAN's. Ook deze kast blijft bewaard zonder stroom.
- **ROM** is de **vaste handleiding** bij de deur. Hier staat de opstartcode (bootstrap en ROMMON) die het apparaat wakker maakt. Je kunt er zelf niets in opslaan.

Bij het opstarten leest het apparaat eerst **ROM**, haalt dan Cisco IOS uit **flash**, laadt `startup-config` uit **NVRAM** en zet alles klaar in **RAM**. Met het **config-register** op een router bepaal je of hij die NVRAM-lade opent of overslaat.

> [!INFO] Elke wijziging die je intikt staat eerst alleen in **RAM** (`running-config`). Pas na opslaan naar **NVRAM** (`startup-config`) blijft je werk bewaard na een herstart.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **RAM** | De werkbank. Snel, maar leeg zodra de stroom uitvalt. Bevat `running-config`. |
| **NVRAM** | De bureaulade voor instellingen. Blijft bewaard zonder stroom. Bevat `startup-config`. |
| **Flash** | De grote archiefkast. Blijft bewaard zonder stroom. Bevat het IOS-image (`.bin`) en op switches `vlan.dat`. |
| **ROM** | De vaste fabriekshandleiding. Bevat POST, bootstrap en ROMMON voor noodherstel. |
| **`dir` / `show flash:`** | In de archiefkast kijken: welke bestanden staan erop en hoeveel ruimte is er vrij? |
| **`show version`** | Het paspoort van het apparaat: IOS-versie, geheugen, uptime en het `config-register`. |
| **`copy`** | Een bestand kopiëren van de ene plek naar de andere, bijvoorbeeld naar NVRAM of TFTP. |
| **`vlan.dat`** | Een apart bestand in **flash** op een switch waarin gewone VLAN's (1 t/m 1005) staan. |
| **`config-register`** | Een 4-cijferige code op een router (`0x2102` of `0x2142`) die de opstartwijze bepaalt. |

> [!TIP] `erase startup-config` wist op een switch **niet** de VLAN's. `startup-config` staat in NVRAM, maar `vlan.dat` staat in flash.

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats drie apparaten: **R1** (Cisco 2911 router), **SW1** (Catalyst 2960 switch) en **SRV1** (Generic Server). Verbind **R1** `G0/0` met **SW1** `Fa0/1` en **SRV1** `Fa0` met **SW1** `Fa0/2` (straight-through).

**IP-plan (`192.168.10.0/24`):**

| Apparaat | Interface | IP-adres | Subnetmasker | Gateway |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | n.v.t. |
| **SW1** | `Vlan1` | `192.168.10.2` | `255.255.255.0` | `192.168.10.1` |
| **SRV1** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |

Stel het IP-adres op **SRV1** in onder *Desktop > IP Configuration* en check onder *Services > TFTP* dat TFTP op **On** staat.

### Oefening 1: In de kasten kijken met `show version`, `show flash:` en `dir`

Open de CLI van **R1** en bekijk eerst wat er in de kasten staat:

```cisco safe
Router> enable
Router# show version
Router# show flash:
Router# dir
Router# dir nvram:
```

In `show version` zie je het IOS-image, het geheugen en onderaan het `config-register`:

```text output
System image file is "flash0:c2900-universalk9-mz.SPA.151-4.M4.bin"
...
255K bytes of non-volatile configuration memory.
250880K bytes of ATA System CompactFlash 0 (Read/Write)

Configuration register is 0x2102
```

In `show flash:` (of `dir`) zie je de bestanden in flash en de vrije ruimte:

```text output
System flash directory:
File  Length   Name/status
  3   33591768 c2900-universalk9-mz.SPA.151-4.M4.bin
[33591768 bytes used, 222155736 available, 255747504 total]
```

***

### Oefening 2: Opslaan in NVRAM en back-uppen met `copy`

Stel eerst naam en IP-adres op **R1** in (dit staat nu alleen nog in RAM):

```cisco change
Router# configure terminal
Router(config)# hostname R1
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
```

Test de verbinding naar **SRV1**, sla op in NVRAM en maak een TFTP-back-up:

```cisco safe
R1# ping 192.168.10.10
```

```cisco change
R1# copy running-config startup-config
R1# copy running-config tftp:
```

Bij `copy running-config startup-config` druk je op **Enter**. Bij `copy running-config tftp:` vul je het IP van **SRV1** en een bestandsnaam in:

```text output
Address or name of remote host []? 192.168.10.10
Destination filename [R1-confg]? R1-backup.txt

Writing running-config...!!
[OK - 684 bytes]
```

Controleer met `dir nvram:` dat `startup-config` gevuld is en kijk op **SRV1 > Services > TFTP** of `R1-backup.txt` erbij staat.

***

### Oefening 3: `delete flash:vlan.dat` op SW1 en `config-register` op R1

Maak op **SW1** een test-VLAN aan en kijk daarna in flash:

```cisco change
Switch> enable
Switch# configure terminal
Switch(config)# hostname SW1
SW1(config)# vlan 10
SW1(config-vlan)# name KLAS10
SW1(config-vlan)# end
```

```cisco safe
SW1# dir flash:
```

Je ziet nu `vlan.dat` in flash staan. Om SW1 echt helemaal leeg te maken, wis je NVRAM én `vlan.dat`, en herstart je daarna:

```cisco danger
SW1# erase startup-config
SW1# delete flash:vlan.dat
```

```cisco change
SW1# reload
```

Bevestig `delete flash:vlan.dat` twee keer met **Enter** en kies bij `reload` voor **no** op `Save? [yes/no]`. Na de herstart laat `show vlan brief` zien dat VLAN 10 weg is.

> [!LET OP] `erase startup-config` en `delete flash:vlan.dat` zijn definitief. Verwijder nooit het `.bin`-image in flash! Let ook op: `config-register` werkt op Cisco-routers (zoals de 2911), niet op een Catalyst 2960-switch in Packet Tracer.

## Kleine testvragen (check of je het snapt)

1. In welk geheugen staat `running-config`, en wat gebeurt ermee als de stroom uitvalt?
2. Je doet op een switch `erase startup-config` en `reload`, maar VLAN 10 bestaat nog steeds. Waarom?
3. Met welk commando zie je welke bestanden in flash staan en hoeveel vrije ruimte er nog is?
4. Wat is het verschil tussen `config-register 0x2102` en `0x2142` op een router?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | In **RAM**. Zodra de stroom uitvalt, is alles in RAM verdwenen. |
| **Vraag 2** | Gewone VLAN's staan in **`flash:vlan.dat`**, niet in NVRAM. Je moet ook `delete flash:vlan.dat` uitvoeren. |
| **Vraag 3** | **`show flash:`** of **`dir`** (`dir flash:`). Met `show version` zie je welk image actief draait. |
| **Vraag 4** | **`0x2102`** laadt normaal `startup-config` uit NVRAM. **`0x2142`** slaat `startup-config` over (voor wachtwoordherstel). |

## Wat doe je als het niet werkt?

1. **TFTP-back-up geeft `Timed out`.** Controleer met `ping 192.168.10.10` of R1 de server bereikt, of `G0/0` op `no shutdown` staat en of TFTP op **SRV1** aan staat.
2. **Na `reload` zijn al je instellingen weg.** Je vergat `copy running-config startup-config`, of het `config-register` staat op `0x2142`.
3. **`config-register` geeft `% Invalid input detected`.** Je typt het op een switch (2960) of niet in `configure terminal`.

> [!TIP] Twijfel je in Packet Tracer welke opties `dir` of `copy` kennen op jouw model? Typ `dir ?` of `copy ?` voor de exacte lijst.

## Mini-fout-experiment: de "verdwenen" configuratie (`0x2142`)

Test op **R1** (nadat je in Oefening 2 hebt opgeslagen) wat een verkeerd `config-register` doet:

```cisco change
R1# configure terminal
R1(config)# config-register 0x2142
R1(config)# end
R1# reload
```

Kies **no** bij `Save? [yes/no]` en na het opstarten ook **no** bij de initial configuration dialog. Je prompt heet nu weer `Router>`. Controleer wat er echt aan de hand is:

```cisco safe
Router> enable
Router# show startup-config
Router# show version
```

Je configuratie staat nog veilig in NVRAM, maar onderaan `show version` staat `Configuration register is 0x2142`. Herstel het nu:

```cisco change
Router# configure terminal
Router(config)# config-register 0x2102
Router(config)# end
Router# reload
```

Kies opnieuw **no** bij opslaan (anders overschrijf je `startup-config` met een lege config!). Na het herstarten is **R1** weer helemaal terug.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan het verschil uitleggen tussen **RAM**, **NVRAM**, **flash** en **ROM**.
- [ ] Ik kan met `show version`, `show flash:` en `dir` het IOS-image en bestanden bekijken.
- [ ] Ik heb met `copy` opgeslagen naar NVRAM en een TFTP-back-up gemaakt op **SRV1**.
- [ ] Ik weet waarom een switch pas echt leeg is na `erase startup-config` én `delete flash:vlan.dat`.
- [ ] Ik heb in het mini-fout-experiment gezien hoe `0x2142` werkt en hoe ik terugga naar `0x2102`.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang over bestandssystemen: [Cisco bestandssystemen (uitgebreid)](cisco-bestandssystemen-verify-md5)
- Alles over opstartcodes: [Cisco config-register (0x2102 en 0x2142)](cisco-config-register-uitleg)
- Apparaat netjes resetten: [Fabrieksinstellingen (write erase)](cisco-factory-reset-write-erase)
