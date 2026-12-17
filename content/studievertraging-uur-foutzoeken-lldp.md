---
id: studievertraging-foutzoeken-lldp
title: Fout zoeken bij Onderwerp 6: LLDP: 5 kapotte netwerken repareren in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen fout zoeken bij LLDP met een vaste 4-stappen-aanpak en 5 herkenbare kapotte situaties op Cisco-switches, inclusief show-uitvoer, oorzaak en oplossing.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: IEEE 802.1AB (LLDP)
difficulty: gemiddeld
tech: [LLDP, CDP, Cisco IOS, Layer 2, Catalyst, Packet Tracer]
tags: [lldp, fout zoeken, troubleshooting, show lldp, show lldp neighbors, lldp run, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-lldp, cisco-cdp-lldp, cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een werkend netwerk nabouwen is fijn voor de commando's, maar pas als er iets **kapot** is merk je of je de techniek echt snapt. Vergelijk het met een fiets: pas als de ketting eraf ligt leer je hoe hij werkt. Bij **LLDP** (het digitale visitekaartje tussen switches) zie je bijvoorbeeld geen buren, of leest een laptop juist te veel mee. Door dit rustig op te sporen raak je op een toets of stage niet in paniek.

> [!LET OP] Niet elke versie of switch in Cisco Packet Tracer ondersteunt alle LLDP-commando's (zoals `show lldp interface`). Werkt een commando niet in jouw versie? Gebruik dan de voorbeelduitvoer hieronder om te oefenen, of test op een echte switch.

## De vaste 4-stappen-aanpak

Begin nooit zomaar dingen te veranderen. Gebruik bij elke storing deze vier stappen:

1. **Eerst kijken:** Lees het symptoom en verzamel bewijs met `show`-commando's. Verander nog niets.
2. **Dan denken:** Vergelijk wat je ziet met hoe LLDP hoort te werken. Staat de hoofdschakelaar aan? Is de poort up? Sturen beide kanten een kaartje?
3. **Dan één ding veranderen:** Pas precies die ene instelling aan. Niet vijf dingen tegelijk, anders weet je niet wat hielp.
4. **Dan opnieuw controleren:** Typ het `show`-commando nog eens (wacht bij LLDP zo nodig 30 seconden) en check of het opgelost is.

> [!TIP] Lees bij elke situatie eerst de uitvoer en bedenk zelf de oorzaak voordat je naar het antwoord kijkt.

***

## Situatie 1: Een foutmelding in plaats van een burentabel

**Symptoom:** Je hebt twee nieuwe switches (**SW1** en **SW2**) met een kabel verbonden op poort `Gi0/1`. Je wilt op SW1 kijken of SW2 al in de LLDP-burentabel staat, maar je krijgt helemaal geen tabel te zien.

Je kijkt eerst met deze `show`-commando's op SW1:

```cisco safe
SW1# show lldp
SW1# show lldp neighbors
```

Dit is wat SW1 teruggeeft:

```text output
SW1# show lldp
% LLDP is not enabled
SW1# show lldp neighbors
% LLDP is not enabled
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** LLDP staat op Cisco-switches standaard **uit**. Zonder de hoofdschakelaar (`lldp run`) stuurt en ontvangt SW1 niets. Dat is anders dan bij CDP, dat meestal standaard aan staat.

**Oplossing:** Zet LLDP globaal aan op SW1 (en check ook SW2 met `show lldp`):

```cisco change
SW1# configure terminal
SW1(config)# lldp run
SW1(config)# end
```

Check met `show lldp` of er `Status: ACTIVE` staat, wacht 30 seconden en typ opnieuw `show lldp neighbors`.

***

## Situatie 2: Eenrichtingsverkeer tussen twee switches

**Symptoom:** Op zowel **SW1** als **SW2** heb je LLDP globaal aangezet. Als je op SW2 kijkt met `show lldp neighbors`, zie je SW1 keurig staan. Maar als je op SW1 kijkt, blijft de lijst helemaal leeg! Het lijkt wel alsof SW2 wel luistert, maar zelf niets terugzegt.

Je kijkt op beide switches naar de burentabel en naar de instellingen van poort `Gi0/1`:

```cisco safe
SW1# show lldp neighbors
SW2# show lldp interface gigabitethernet0/1
```

Dit is de uitvoer die je krijgt:

```text output
SW1# show lldp neighbors
Device ID           Local Intf     Hold-time  Capability      Port ID

Total entries displayed: 0

SW2# show lldp interface gigabitethernet0/1
GigabitEthernet0/1:
    Tx: disabled
    Rx: enabled
    Tx state: IDLE
    Rx state: WAIT FOR FRAME
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Kijk naar `Tx: disabled` op SW2. `Tx` is *transmit* (versturen) en `Rx` is *receive* (ontvangen). Op poort `Gi0/1` van SW2 staat het versturen uit (door `no lldp transmit`). SW2 ontvangt dus wel het kaartje van SW1, maar stuurt niets terug.

**Oplossing:** Zet het versturen op `Gi0/1` van SW2 weer aan:

```cisco change
SW2# configure terminal
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# lldp transmit
SW2(config-if)# end
```

Wacht 30 seconden en check op SW1 opnieuw met `show lldp neighbors`. Nu staat SW2 er wel bij.

***

## Situatie 3: LLDP staat overal goed, maar de buur blijft spoorloos

**Symptoom:** Je hebt een extra kabel gelegd tussen **SW1** en **SW2** op poort `Gi0/2`. Op beide switches staat `lldp run` aan en op poort `Gi0/2` staan zowel `Tx` als `Rx` op `enabled`. Toch zie je na een minuut wachten nog steeds geen buur op `Gi0/2`.

Je controleert eerst de LLDP-status en daarna de poortstatus zelf op SW1:

```cisco safe
SW1# show lldp neighbors
SW1# show ip interface brief
```

Dit is wat SW1 laat zien:

```text output
SW1# show lldp neighbors
Device ID           Local Intf     Hold-time  Capability      Port ID

Total entries displayed: 0

SW1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/1     unassigned      YES unset  down                  down
GigabitEthernet0/2     unassigned      YES unset  administratively down down
Vlan1                  192.168.1.10    YES manual up                    down
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Bij `GigabitEthernet0/2` staat `administratively down`. De poort is handmatig uitgezet met `shutdown`. Net als bij een dichtgeplakte brievenbus kunnen er dan geen visitekaartjes doorheen. LLDP werkt op Laag 2 en heeft eerst een werkende fysieke link (Laag 1: `up / up`) nodig.

**Oplossing:** Zet poort `Gi0/2` op SW1 aan met `no shutdown`:

```cisco change
SW1# configure terminal
SW1(config)# interface gigabitethernet0/2
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Check met `show ip interface brief` of de poort `up / up` is en controleer na 30 seconden `show lldp neighbors`.

***

## Situatie 4: Wel een buur bij CDP, maar niet bij LLDP

**Symptoom:** **SW1** is verbonden met een andere Cisco-switch (**SW3**). Een klasgenoot zegt: "De verbinding werkt, kijk maar bij `show cdp neighbors`! Maar `show lldp neighbors` op SW1 blijft leeg, terwijl ik `lldp run` op SW1 echt heb aangezet."

Je controleert zowel CDP als LLDP op SW1 en daarna LLDP op SW3:

```cisco safe
SW1# show cdp neighbors
SW1# show lldp
SW3# show lldp
```

Dit krijg je terug:

```text output
SW1# show cdp neighbors
Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW3              Gig 0/1           165              S I   WS-C2960  Gig 0/1

SW1# show lldp
Global LLDP Information:
    Status: ACTIVE
    LLDP advertisements are sent every 30 seconds
    LLDP hold time advertised is 120 seconds
    LLDP interface reinitialisation delay is 2 seconds

SW3# show lldp
% LLDP is not enabled
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** CDP en LLDP zijn twee losse talen. Omdat SW1 en SW3 allebei Cisco zijn, praten ze standaard al CDP. Op SW3 is `lldp run` vergeten, dus SW3 antwoordt niet op LLDP.

**Oplossing:** Zet LLDP ook aan op SW3:

```cisco change
SW3# configure terminal
SW3(config)# lldp run
SW3(config)# end
```

Wacht 30 seconden en check op SW1 opnieuw met `show lldp neighbors`. Nu staat SW3 er ook bij.

> [!INFO] Ezelsbruggetje: CDP is het "Cisco-dialect" (standaard aan) en LLDP is de "wereldtaal" (op Cisco standaard uit). Ze zetten elkaar nooit aan of uit.

***

## Situatie 5: Een laptop op een werkplekpoort leest de switchgegevens mee

**Symptoom:** Tijdens een controle op veiligheid prikt een docent een laptop op werkplekpoort `Fa0/10` van **SW1**. Met een netwerkscanner ziet de laptop ineens de naam van SW1, het poortnummer en de softwareversie voorbijkomen via LLDP. Jij bent verbaasd, want je had die poort toch al beveiligd met `no cdp enable`?

Je kijkt eerst naar de LLDP-status en de configuratie van poort `Fa0/10`:

```cisco safe
SW1# show lldp interface fastethernet0/10
SW1# show running-config interface fastethernet0/10
```

Dit is de uitvoer:

```text output
SW1# show lldp interface fastethernet0/10

FastEthernet0/10:
    Tx: enabled
    Rx: enabled
    Tx state: IDLE
    Rx state: WAIT FOR FRAME

SW1# show running-config interface fastethernet0/10
interface FastEthernet0/10
 switchport access vlan 10
 switchport mode access
 no cdp enable
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Zodra je `lldp run` aanzet, gaat LLDP aan op **alle** poorten — ook werkplekpoorten. Omdat CDP en LLDP losse protocollen zijn, zet `no cdp enable` alleen CDP uit. LLDP blijft zijn visitekaartje gewoon naar de laptop sturen.

**Oplossing:** Zet op `Fa0/10` zowel versturen als ontvangen van LLDP uit:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/10
SW1(config-if)# no lldp transmit
SW1(config-if)# no lldp receive
SW1(config-if)# end
```

Check daarna met `show lldp interface fastethernet0/10` of `Tx` en `Rx` allebei op `disabled` staan.

***

## Aftekenlijst

Vink af wat je na deze 5 situaties zelfstandig kunt:

- [ ] Ik gebruik bij elke storing de 4 stappen: eerst kijken, dan denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken meteen `% LLDP is not enabled` en weet dat `lldp run` op **beide** kanten nodig is.
- [ ] Ik kan met `show lldp interface` zien of `Tx` (versturen) of `Rx` (ontvangen) op een poort uit staat.
- [ ] Ik controleer bij een lege burentabel ook altijd met `show ip interface brief` of de poort wel `up / up` is.
- [ ] Ik haal CDP en LLDP niet door elkaar en weet dat `no cdp enable` op een gebruikerspoort LLDP niet uitzet.

## Handige vervolgstappen

- Terug naar het overzicht van alle onderwerpen: [Studieplan](studievertraging-studieplan)
- De uitleg en oefeningen nog eens rustig doornemen: [Onderwerp 6: LLDP](studievertraging-oefenen-lldp)
- Meer diepgang over CDP, LLDP en poortbeveiliging: [Cisco CDP en LLDP](cisco-cdp-lldp)
