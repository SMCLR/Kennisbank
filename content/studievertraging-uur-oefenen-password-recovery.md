---
id: studievertraging-oefenen-password-recovery
title: Onderwerp 40 oefenen (Password Recovery): Wachtwoord herstellen via ROMMON en config-register in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beheer
description: Leer in simpele taal hoe wachtwoordherstel (password recovery) werkt met ROMMON en config-register 0x2142, en wat je wel en niet in Packet Tracer kunt oefenen.
kind: procedure
platform: Cisco IOS-routers (1941/2911) en Catalyst 2960-switches in Packet Tracer
version: Cisco IOS 15.x (concept en Packet Tracer-lab)
difficulty: gemiddeld
tech: [Cisco IOS, ROMMON, config-register, NVRAM, Packet Tracer]
tags: [password recovery, wachtwoordherstel, rommon, config-register, 0x2142, 0x2102, enable secret, confreg, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-wachtwoordherstel-rommon-concept, cisco-config-register-uitleg, cisco-configuratie-opslaan-back-uppen, cisco-factory-reset-write-erase]
rights: Oefenen in Packet Tracer vereist geen speciale rechten; in het echt alleen met fysieke toegang en toestemming
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor: het computerlokaal op school zit op slot met een cijferslot en niemand weet de code meer. Alle spullen staan nog binnen, maar je komt niet verder. Dat gebeurt ook als iemand het `enable secret`-wachtwoord van een Cisco-router of -switch vergeet.

Gelukkig heeft de conciërge een **reservesleutel**. Als je naast de deur staat, omzeil je daarmee het cijferslot. Je pakt het boekje met alle oude regels, kiest een nieuwe code en zet het slot weer aan.

Op een Cisco-router werkt **password recovery** precies zo. Via een consolekabel onderbreek je het opstarten en kom je in **ROMMON** (de reservesleutel). Met **config-register `0x2142`** vertel je de router dat hij één keer moet opstarten *zonder* de `startup-config` te lezen. Zo kom je zonder wachtwoord binnen, laad je de oude configuratie terug, stel je een nieuw wachtwoord in en zet je het register weer op normaal (`0x2102`).

> [!INFO] Omdat iedereen met fysieke toegang en een consolekabel deze reservesleutel kan gebruiken, staan echte routers en switches altijd in een afgesloten patchkast.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **ROMMON (`rommon 1 >`)** | De noodstand (bootloader) van een router. Start vóór Cisco IOS en werkt als de reservesleutel. |
| **Config-register** | Een instelgetal in de router dat bepaalt *hoe* hij opstart. |
| **`0x2102`** | Normale opstartstand: laad Cisco IOS en lees de `startup-config`. |
| **`0x2142`** | Herstelstand: laad Cisco IOS, maar **sla de `startup-config` over** (geen wachtwoordvraag). |
| **NVRAM (`startup-config`)** | Vast geheugen met opgeslagen instellingen en wachtwoorden. |
| **RAM (`running-config`)** | Werkgeheugen met de instellingen die nu actief zijn. |
| **Mode-knop (switch)** | Fysieke knop op een echte Catalyst-switch om in de noodstand (`switch:`) te komen. |

> [!TIP] Eerst nog even opfrissen hoe opslaan werkt? Kijk bij [Configuratie opslaan en back-uppen](cisco-configuratie-opslaan-back-uppen).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats **R1** (Cisco 1941), **SW1** (Cisco 2960) en **PC1**. Verbind **PC1** (`FastEthernet0`) met **SW1** (`FastEthernet0/1`) en **SW1** (`GigabitEthernet0/1`) met **R1** (`GigabitEthernet0/0`) via Copper Straight-Through kabels. Sluit ook een lichtblauwe **Console**-kabel aan tussen **PC1** (`RS 232`) en **R1** (`Console`).

| Apparaat | Interface | IP-adres | Subnetmasker | Gateway |
|---|---|---|---|---|
| **R1** | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` | n.v.t. |
| **PC1** | `FastEthernet0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |

Stel het IP-adres op **PC1** in via *Desktop → IP Configuration*.

### Oefening 1: R1 op slot zetten en het config-register bekijken

Open de CLI van **R1** (of *Desktop → Terminal* op PC1).

**Stap 1: Geef R1 een naam, IP-adres en wachtwoord, en sla op**

```cisco change
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# enable secret GEHEIM123
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
R1# copy running-config startup-config
```

Druk op `Enter` om `Destination filename [startup-config]?` te bevestigen.

**Stap 2: Test de verbinding en bekijk het config-register**

```cisco safe
R1# ping 192.168.10.10
R1# show version
```

De ping naar PC1 slaagt. Scroll bij `show version` helemaal naar onderen. Daar zie je deze belangrijke regel:

```text output
Configuration register is 0x2102
```

Dat betekent dat R1 nu in de normale stand staat. Doe nu even `exit` tot je terug bent bij `R1>` en typ `enable`. Je ziet dat R1 om een wachtwoord vraagt. Doe net alsof je `GEHEIM123` bent vergeten!

***

### Oefening 2: Wachtwoord herstellen via ROMMON en `0x2142`

Nu pakken we de reservesleutel van de conciërge erbij. We willen in **ROMMON** komen om het config-register tijdelijk op `0x2142` te zetten.

> [!LET OP] Eerlijk over Packet Tracer: opstarten onderbreken met `Ctrl+C` werkt op een 1941-router, maar de timing is kieskeurig en verschilt soms per PT-versie. Lukt het niet? Zet op tabblad **Physical** de schakelaar van R1 uit en aan, klik meteen op **CLI** en druk direct een paar keer op `Ctrl+C` tijdens de `#`-tekens.

**Stap 1: Ga naar ROMMON en stel `0x2142` in**

Bij de prompt `rommon 1 >` typ je:

```text output
rommon 1 > confreg 0x2142
You must reset or power cycle for new config to take effect
rommon 2 > reset
```

R1 start opnieuw op zonder `startup-config`. Typ **`no`** bij de setup-dialoog.

**Stap 2: Kom zonder wachtwoord binnen en laad de oude configuratie**

```cisco change
Router> enable
Router# copy startup-config running-config
```

Druk op `Enter` om te bevestigen. De prompt springt terug van `Router#` naar **`R1#`**: je oude instellingen zijn terug!

**Stap 3: Nieuw wachtwoord instellen en register terugzetten**

```cisco change
R1# configure terminal
R1(config)# enable secret NIEUW2026
R1(config)# config-register 0x2102
R1(config)# end
```

***

### Oefening 3: Poorten aanzetten, opslaan en het verschil met een switch

Bij opstarten met `0x2142` beginnen routerpoorten als `administratively down`. Controleer ze dus altijd!

**Stap 1: Controleer poorten, zet `G0/0` aan en sla op**

```cisco safe
R1# show ip interface brief
```

Staat `GigabitEthernet0/0` uit? Zet hem aan, sla op en herstart:

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# no shutdown
R1(config-if)# end
R1# copy running-config startup-config
R1# reload
```

**Stap 2: Test na de herstart**

Log in met `NIEUW2026` en test of `show version` weer `0x2102` toont en de ping naar PC1 werkt:

```cisco safe
R1# show version
R1# ping 192.168.10.10
```

**Stap 3: Hoe werkt een Catalyst 2960-switch (SW1)?**

Bekijk op **SW1** waar de configuratie staat:

```cisco safe
SW1> enable
SW1# dir flash:
```

Op een echte Catalyst 2960 gebruik je geen `0x2142`, maar houd je tijdens het aanzetten de **Mode-knop** ingedrukt tot `switch:` verschijnt. Daar draai je `flash_init`, hernoem je `flash:config.text` naar `flash:config.old`, start je op met `boot`, hernoem je terug en zet je een nieuw wachtwoord.

> [!LET OP] Eerlijk over Packet Tracer: de virtuele 2960 heeft **geen werkende Mode-knop** voor de `switch:`-bootloader. Leer de switch-stappen als theorie en oefen het echte herstel op een router.

## Kleine testvragen (check of je het snapt)

1. Met welke waarde van `config-register` sla je de `startup-config` eenmalig over?
2. Waarom mag je na opstarten met `0x2142` niet meteen `copy running-config startup-config` doen?
3. Wat gebeurt er als je vergeet `config-register 0x2102` terug te zetten?
4. Waarom werkt `confreg 0x2142` niet op een Catalyst 2960-switch?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **`0x2142`**. IOS start zonder de `startup-config` uit NVRAM te lezen. |
| **Vraag 2** | Dan overschrijf je de oude `startup-config` met een lege configuratie. Doe eerst `copy startup-config running-config`. |
| **Vraag 3** | Bij elke herstart slaat de router de `startup-config` over en lijkt hij leeg. |
| **Vraag 4** | Een Catalyst-switch gebruikt de **Mode-knop** en het hernoemen van `flash:config.text`. |

## Wat doe je als het niet werkt?

Top 3 beginnersfouten:

1. **Verkeerde kopieerrichting.** Eerst `copy running-config startup-config` typen wist je oude configuratie. Gebruik altijd eerst `copy startup-config running-config`.
2. **Poorten vergeten aan te zetten.** Na `0x2142` staan routerpoorten vaak `administratively down`. Controleer `show ip interface brief` en geef `no shutdown`.
3. **`0x2102` vergeten of niet herstart.** Zie je bij `show version` nog `0x2142 (will be 0x2102 at next reload)`, dan moet je nog `reload` uitvoeren.

### Mini-fout-experiment: wat als je `0x2102` vergeet?

Zet op **R1** bewust `config-register 0x2142` en herstart:

```cisco change
R1# configure terminal
R1(config)# config-register 0x2142
R1(config)# end
R1# reload
```

R1 start kaal op als `Router>`, terwijl `show startup-config` laat zien dat je instellingen er nog zijn! Herstel daarna met `copy startup-config running-config`, `config-register 0x2102`, `no shutdown` op `G0/0`, opslaan en `reload`.

## Aftekenlijst (klaar met Onderwerp 40?)

- [ ] Ik kan met de reservesleutel uitleggen waarom fysieke beveiliging van routers belangrijk is.
- [ ] Ik ken het verschil tussen `config-register 0x2102` en `0x2142`.
- [ ] Ik heb in Packet Tracer een router-wachtwoord hersteld zonder de configuratie te verliezen.
- [ ] Ik weet waarom `copy startup-config running-config` en `no shutdown` nodig zijn.
- [ ] Ik weet hoe switch-herstel werkt en wat Packet Tracer daarin niet ondersteunt.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer technische achtergrond: [Wachtwoordherstel en ROMMON](cisco-wachtwoordherstel-rommon-concept)
- Alles over het config-register: [Cisco config-register (0x2102 en 0x2142)](cisco-config-register-uitleg)
