---
id: studievertraging-oefenen-lab
title: Stap 1 oefenen (Lab): Packet Tracer en kabels in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Lab
description: Leer in simpele taal hoe je in Packet Tracer apparaten plaatst, de juiste kabel kiest, IP-adressen invult en waarom het lampje eerst oranje is.
kind: procedure
platform: Cisco Packet Tracer (Logical werkveld)
version: Packet Tracer 8.x
difficulty: beginner
tech: [Packet Tracer, Cisco IOS, Catalyst 2960, PC, Console]
tags: [studieplan, jip en janneke, oefenen, lab, packet tracer, kabels, straight-through, cross-over, console, ping, studievertraging]
wp: [B1-K2-W1]
related: [studievertraging-studieplan, studievertraging-devices-aanmaken, studievertraging-oefenen-basis]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: general
errorcodes: []
source: Cisco Packet Tracer hulpdocumentatie | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Zie Cisco Packet Tracer als een digitale bouwdoos voor netwerken. In plaats van dure switches en echte kabels op je bureau, sleep je apparaten gewoon op je scherm. Je kunt niks kapotmaken, dus het is de beste plek om rustig te oefenen.

Een netwerk bouwen lijkt een beetje op een stekkerdoos in huis. Je hebt apparaten (zoals een PC), een verdeelblok (de switch) en kabels die alles aan elkaar knopen. Kies je de verkeerde stekker of vul je een verkeerd huisnummer (IP-adres) in? Dan kunnen de apparaten niet met elkaar praten.

In deze eerste stap leer je drie basisdingen: apparaten neerzetten, de juiste kabel kiezen en testen of twee computers elkaar kunnen bereiken. Meer niet. Zodra dit lukt, heb je de basis voor alle volgende lessen te pakken!

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat is het in gewone taal? |
|---|---|
| **Switch** | Een slimme verdeeldoos voor netwerkkabels. Meerdere computers prik je hierin, zodat ze samen een netwerk vormen. Wij gebruiken de **2960**. |
| **PC** | Een gewone computer op het werkveld. Hiermee test je of je netwerk werkt (bijvoorbeeld met `ping`). |
| **Straight-through kabel** | De "rechte" netwerkkabel (zwarte doorgetrokken lijn). Gebruik deze tussen **verschillende** apparaten, zoals een PC en een switch. |
| **Cross-over kabel** | De "gekruiste" netwerkkabel (zwarte gestippelde lijn). Gebruik deze tussen **dezelfde** apparaten, zoals een switch en een andere switch. |
| **Console-kabel** | De lichtblauwe kabel waarmee je een PC (poort `RS 232`) verbindt met de `Console`-poort van een switch om de switch in te stellen. |
| **IP-adres** | Het digitale huisnummer van een computer in het netwerk, zoals `192.168.10.10`. Zonder huisnummer kan een berichtje niet bezorgd worden. |
| **Oranje / groen lampje** | **Groen** betekent: de verbinding is klaar en werkt. **Oranje** betekent: de switch is nog even aan het opstarten en checken (duurt ongeveer 30 seconden). **Rood** betekent: de verbinding ligt eruit of de kabel klopt niet. |

> [!TIP] Gebruik in Packet Tracer liever niet de automatische bliksemschicht-kabel. Als je zelf de kabel kiest, leer je meteen het verschil tussen straight-through en cross-over.

## Stap voor stap oefenen (3 kleine opdrachten)

Open Cisco Packet Tracer. Je ziet een groot wit werkveld (het **Logical** werkveld). Linksonder kies je apparaten en kabels. Neem de tijd en doe de drie opdrachten rustig één voor één.

### Oefening 1: Bouw je eerste mini-netwerk

**Doel:** Twee PC's aan één switch hangen en een testberichtje (`ping`) sturen van PC1 naar PC2.

1. **Zet de switch neer.** Klik linksonder op **Network Devices** > **Switches**. Sleep een **2960** naar het midden van het witte veld. Klik op de naam eronder en verander die in `S1`.
2. **Zet twee PC's neer.** Klik linksonder op **End Devices**. Sleep twee keer een **PC** naar het veld, links en rechts van de switch. Noem ze `PC1` en `PC2`.
3. **Kies de juiste kabel.** Een PC en een switch zijn **verschillende** apparaten. Je kiest dus een **Copper Straight-Through** kabel (bij **Connections**, het bliksemschicht-icoon linksonder, de zwarte doorgetrokken lijn).
4. **Sluit PC1 en PC2 aan.**
   - Klik op `PC1`, kies `FastEthernet0`. Klik op `S1`, kies `FastEthernet0/1`.
   - Pak nog een **Copper Straight-Through** kabel. Klik op `PC2`, kies `FastEthernet0`. Klik op `S1`, kies `FastEthernet0/2`.
5. **Kijk naar de lampjes.** De driehoekjes bij de switch zijn eerst **oranje**. Wacht ongeveer 30 seconden, of klik onderaan op **Fast Forward Time** (de dubbele pijl naar rechts). Ze worden nu **groen**!
6. **Geef PC1 een IP-adres.** Klik op `PC1` > tabblad **Desktop** > **IP Configuration**. Kies **Static** en vul in:

```text output
IPv4 Address:     192.168.10.10
Subnet Mask:      255.255.255.0
```

7. **Geef PC2 een IP-adres.** Klik op `PC2` > tabblad **Desktop** > **IP Configuration**. Kies **Static** en vul in:

```text output
IPv4 Address:     192.168.10.11
Subnet Mask:      255.255.255.0
```

8. **Test de verbinding met ping.** Ga terug naar `PC1` > tabblad **Desktop** > **Command Prompt**. Typ dit commando en druk op Enter:

```cmd safe
ping 192.168.10.11
```

Als alles goed is, krijg je vier keer antwoord terug:

```text output
Reply from 192.168.10.11: bytes=32 time<1ms TTL=128
```

Gelukt? Top! Je hebt zojuist je eerste werkende netwerk gebouwd.

> [!INFO] Het veld Default Gateway mag je in deze oefening leeg laten. Een gateway heb je pas nodig als je naar een ander netwerk wilt via een router.

### Oefening 2: Hang een tweede switch eraan

**Doel:** Een tweede switch (`S2`) koppelen aan `S1`, de juiste kabel kiezen en zien wat het oranje lampje doet.

1. **Plaats een tweede switch.** Sleep nog een **2960** switch naar het werkveld en noem deze `S2`.
2. **Bedenk eerst welke kabel je nodig hebt.** `S1` en `S2` zijn **dezelfde** soort apparaten (allebei een switch). Welke kabel hoort daarbij? Juist: de **Copper Cross-Over** kabel (de zwarte gestippelde lijn).
3. **Verbind de switches.** Klik met de cross-over kabel op `S1` (`FastEthernet0/24`) en daarna op `S2` (`FastEthernet0/24`).
4. **Kijk naar de lampjes.** Beide lampjes zijn nu **oranje**. Dat is heel normaal! De switches overleggen even met elkaar om te voorkomen dat er een lus in het netwerk ontstaat (dat heet STP).
5. **Spoel de tijd door.** Klik onderaan op **Fast Forward Time** (de dubbele pijl naar rechts). Je ziet dat de oranje lampjes meteen **groen** worden.
6. **Verplaats PC2 naar de nieuwe switch (extra check).** Klik in de balk bovenin op het kruisje (**Delete**), klik op de kabel tussen `PC2` en `S1` om die weg te halen, en druk op `Esc` om weer normaal te kunnen klikken. Verbind `PC2` (`FastEthernet0`) nu met een **Straight-Through** kabel aan `S2` (`FastEthernet0/2`).
7. **Spoel door en ping opnieuw.** Klik op **Fast Forward Time** tot alle lampjes groen zijn. Open op `PC1` de **Command Prompt** en typ opnieuw:

```cmd safe
ping 192.168.10.11
```

Krijg je weer `Reply from 192.168.10.11`? Super! Het berichtje reist nu van `PC1` naar `S1`, over de cross-over kabel naar `S2`, en komt netjes aan bij `PC2`.

### Oefening 3: Maak het bewust even stuk

**Doel:** Zien wat er gebeurt als je een foutje maakt. Zo herken je storingen later veel sneller!

1. **Test A: Verkeerde kabel tussen switches.** Haal de cross-over kabel tussen `S1` en `S2` weg. Leg nu bewust een **Straight-Through** kabel tussen `S1` (`Fa0/24`) en `S2` (`Fa0/24`). Kijk naar de lampjes: blijven ze **rood**? Dat is het teken dat de kabel niet klopt in Packet Tracer. Vervang hem daarna weer door een **Cross-Over** kabel en druk op **Fast Forward Time** tot alles groen is.
2. **Test B: Verkeerd IP-adres (ander netwerk).** Open `PC2` > **Desktop** > **IP Configuration**. Verander het IP-adres van `192.168.10.11` in `192.168.20.11` (dus `.20.` in plaats van `.10.`).
3. **Probeer te pingen vanaf PC1.** Typ in de **Command Prompt** van `PC1`:

```cmd safe
ping 192.168.20.11
```

Je ziet nu na even wachten:

```text output
Request timed out.
```

Waarom lukt het niet? Omdat `PC1` in straat `192.168.10` woont en `PC2` ineens in straat `192.168.20`. Een switch kan zonder router geen post bezorgen in een andere straat.

4. **Herstel het weer.** Zet het IP-adres van `PC2` weer terug op `192.168.10.11` en test nog één keer met `ping 192.168.10.11`. Werkt het weer? Dan snap je nu precies hoe je een basisstoring herkent!

> [!LET OP] Sla je werk in Packet Tracer op via **File** > **Save** als je later verder wilt oefenen. Later leer je ook hoe je de instellingen binnenin de switch zelf opslaat.

## Kleine testvragen (check of je het snapt)

Probeer de vier vragen eerst zelf te beantwoorden voordat je naar de antwoorden kijkt.

1. Welke kabel gebruik je tussen een PC en een switch?
2. Welke kabel gebruik je in Packet Tracer tussen twee switches?
3. Je sluit een PC aan op een switch en het lampje bij de switch is oranje. Is er iets kapot?
4. `PC1` heeft IP-adres `192.168.10.10` en `PC2` heeft `192.168.10.10` (precies hetzelfde). Gaat dat goed?

| Vraag | Antwoord |
|---|---|
| 1 | **Copper Straight-Through** (rechte kabel), want een PC en een switch zijn verschillende apparaten. |
| 2 | **Copper Cross-Over** (gekruiste kabel), want twee switches zijn dezelfde apparaten. |
| 3 | **Nee!** Oranje betekent dat de switchpoort nog even aan het opstarten is (STP). Wacht 30 seconden of klik op **Fast Forward Time**. |
| 4 | **Nee!** Elk apparaat in een netwerk moet een eigen, uniek IP-adres (huisnummer) hebben. |

## Wat doe je als het niet werkt?

Loop je vast en krijg je `Request timed out`? Geen paniek. Bijna altijd is het één van deze drie dingen:

1. **De lampjes zijn nog oranje (of rood).**
   Test pas met `ping` als **alle** lampjes langs de route groen zijn. Is een lampje oranje? Klik op **Fast Forward Time**. Is een lampje rood? Check of je de juiste kabel hebt gekozen (cross-over tussen switches, straight-through naar een PC).
2. **Een typfout in het IP-adres of subnetmasker.**
   Open op beide PC's de **Command Prompt** en typ `ipconfig`. Controleer rustig of ze allebei in `192.168.10.x` zitten, of het subnetmasker op allebei `255.255.255.0` is, en of ze niet per ongeluk precies hetzelfde nummer hebben.
3. **Je bent de eerste ping aan het testen.**
   Soms mislukt het allereerste pakketje van een `ping` (`Request timed out`) en werken de volgende drie wel. Dat is heel normaal: de computer moet eerst even opzoeken waar de andere PC zit (dat heet ARP). Stuur de `ping` gewoon nog een keertje!

## Aftekenlijst (klaar voor Stap 2?)

Vink af wat je vandaag zelf hebt gedaan:

- [ ] Ik kan in Packet Tracer een switch (2960) en PC's op het werkveld zetten.
- [ ] Ik weet wanneer ik een straight-through kabel kies en wanneer een cross-over kabel.
- [ ] Ik weet dat een oranje lampje normaal is en hoe ik **Fast Forward Time** gebruik.
- [ ] Ik kan een PC een IP-adres en subnetmasker geven via **Desktop** > **IP Configuration**.
- [ ] Ik kan met `ping` testen of twee PC's elkaar bereiken en ik herken een fout IP-adres.

Heb je alles afgevinkt? Lekker bezig! Dan ben je helemaal klaar voor de volgende stap.

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Wil je alle details en extra opties (zoals routers en console-kabels) lezen? Bekijk [Devices aanmaken (uitgebreid)](studievertraging-devices-aanmaken)
- Klaar om in de switch zelf te typen? Ga door naar [Stap 2 oefenen: Basis](studievertraging-oefenen-basis)
