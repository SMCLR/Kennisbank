---
id: studievertraging-neighbour-discovery
title: Neighbour discovery: CDP en LLDP in de praktijk (wie hangt waar aan)
category: studievertraging-uur
subcategory: Ontdekking
description: Hoe een switch zijn directe buren ontdekt met CDP en LLDP, hoe je de buurtabel leest, waarom een buur soms ontbreekt, en hoe je dat oplost. Met troubleshooting-volgorde.
kind: procedure
platform: Cisco IOS op Catalyst-switches en routers; CDP standaard aan, LLDP standaard uit
version: Cisco CDP en IEEE 802.1AB (LLDP)
difficulty: gemiddeld
tech: [CDP, LLDP, Cisco IOS, Layer 2, Packet Tracer]
tags: [neighbour discovery, neighbor discovery, cdp, lldp, show cdp neighbors, show cdp neighbors detail, show lldp neighbors, device id, local intrfce, holdtime, capability, platform, port id, buur, topologie, troubleshooting, studievertraging]
wp: [B1-K2-W2]
related: [studievertraging-lldp, cisco-topologie-ontdekken-met-cdp, cisco-ios-cdp-lldp-buren-beveiligen-uitschakelen, studievertraging-access-trunking, studievertraging-vtp]
rights: Buurinformatie opvragen mag met show-opdrachten; het aan- of uitzetten van CDP/LLDP vraagt configuratierechten
status: practice
errorcodes: []
source: Cisco Discovery Protocol (CDP) documentatie voor Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); defaults en uitvoer per platform controleren
---

## Doel

Voordat je een netwerk kunt beheren of repareren, moet je weten **wat er met wat verbonden is**. Neighbour discovery is het automatisch ontdekken van de directe buren van een apparaat: welke switch of router zit aan welke poort, en met welke poort aan de andere kant.

Dat is de basis van elke netwerktekening. Een goede tekening kun je controleren op de werkelijkheid, en een afwijking is vaak de oorzaak van een storing.

## Kernbegrippen

- **Neighbour discovery**: het proces waarbij apparaten informatie uitwisselen over zichzelf via Layer 2-berichten die niet verder dan de directe link gaan.
- **CDP (Cisco Discovery Protocol)**: Cisco-eigen protocol, standaard aan op Cisco-apparaten. Werkt alleen tussen Cisco-apparaten.
- **LLDP (Link Layer Discovery Protocol)**: de IEEE-standaard. Werkt tussen alle merken, maar staat op Cisco IOS standaard uit. Uitgebreid uitgelegd in [studievertraging-lldp](studievertraging-lldp).
- **Buurtabel**: de lijst met buren die het apparaat heeft geleerd. Die tabel is tijdelijk: elke buur heeft een holdtime, en verdwijnt als er niets meer komt.
- **Capabilities**: wat voor apparaat de buur is (router, switch, host, telefoon).
- **Platform**: het hardwaretype van de buur, bijvoorbeeld `cisco WS-C2960-24TT-L`.

## Wat je ontdekt, en wat niet

| Informatie | CDP | LLDP |
|---|---|---|
| Naam van de buur | Ja | Ja (systeemnaam) |
| Poort aan jouw kant | Ja | Ja |
| Poort aan de buurkant | Ja | Ja |
| IP-adres van de buur | Ja | Ja (beheeradres) |
| IOS-versie van de buur | Ja | Ja (systeembeschrijving) |
| Native VLAN-mismatch | Ja (waarschuwing) | Nee (CDP-specifiek) |
| Verkeer door een tussenliggende switch heen | Nee | Nee |

[!LET OP] Neighbour discovery ziet alleen de **directe** buur. Een switch die verderop in de keten zit, is niet zichtbaar, tenzij je via de buur verder kijkt.

## Hoe je de buren opvraagt

```cisco safe
SW1# show cdp neighbors
SW1# show cdp neighbors detail
SW1# show cdp neighbors gigabitethernet0/1 detail
SW1# show lldp neighbors
SW1# show lldp neighbors detail
```

Voorbeeld van `show cdp neighbors` (`output`):

```text output
Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone,
                  D - Remote, C - CVTA, M - Two-port Mac Relay

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SW2              Gig 0/1           156        S I         WS-C2960  Gig 0/2
R1               Fas 0/24          137        R S I       ISR4331   Gig 0/0/0
```

Lees de kolommen zo:

- **Device ID**: de naam van de buur. Komt van de hostname van de buur.
- **Local Intrfce**: jouw poort.
- **Holdtme**: resterende tijd voordat de buur verdwijnt. Let op: CDP telt terug van 180.
- **Capability**: `S` is switch, `R` is router, `H` is host, `P` is telefoon.
- **Platform**: het model van de buur.
- **Port ID**: de poort aan de buurkant.

Met `show cdp neighbors detail` zie je ook het IP-adres van de buur en het IOS-type en de versie.

## Hoe je CDP en LLDP aan of uit zet

```cisco change
SW1(config)# cdp run
SW1(config)# interface gigabitethernet0/10
SW1(config-if)# no cdp enable
SW1(config-if)# exit
SW1(config)# no cdp run
```

- `cdp run` en `no cdp run` zetten CDP voor het hele apparaat aan of uit.
- `no cdp enable` op een poort zet CDP op die poort uit. Dat is de gangbare beveiligingsmaatregel op gebruikerspoorten.
- Voor LLDP zie [studievertraging-lldp](studievertraging-lldp).

[!VERIFIEER] `show cdp neighbors` toont alleen buren als CDP aan staat op beide kanten van de link. Zet je CDP uit op één kant, dan zie je de buur ook niet.

## Troubleshooting: de buur ontbreekt

Gebruik deze volgorde. Van fysiek naar logisch. Niet overslaan.

1. **Kabel en link.** Is de poort `up/up`? Gebruik `show interfaces gigabitethernet0/1 status`. Een `down` poort geeft geen buur.
2. **Protocol aan beide kanten.** Staat CDP (`show cdp`) of LLDP (`show lldp`) aan op **beide** switches? Eén kant aan is niet genoeg.
3. **Per poort niet uitgeschakeld.** Staat er `no cdp enable` of `no lldp transmit`/`receive` op een van de poorten? Controleer met `show running-config interface gigabitethernet0/1`.
4. **Holdtime.** Verdwijnt de buur na een tijd? Dan stuurt de buur niet meer. Check of de buur nog aan staat.
5. **Verkeerd protocol.** Heb je een niet-Cisco-apparaat, dan ziet CDP het niet. Gebruik LLDP.
6. **Packet Tracer.** Packet Tracer ondersteunt CDP goed. LLDP beperkt. Als het in de simulator niet werkt, controleer of je de juiste protocol gebruikt.

## Wat de buurtabel je vertelt over een storing

- **Een buur die je verwachtte, ontbreekt.** Kabel, poort uitgeschakeld, of protocol uit.
- **Een buur op een andere poort dan je dacht.** De kabel zit verkeerd. Dat is vaak de bron van een trunk die nooit werkt.
- **Dezelfde buur twee keer.** Er zijn twee verbindingen. Dat kan een gewenste EtherChannel zijn, of een lus.
- **Een onbekend apparaat.** Dat is een mogelijk beveiligingsprobleem: iemand heeft een apparaat aangesloten. Controleer het en zet CDP/LLDP uit op die poort.
- **Native VLAN-mismatch.** CDP meldt dat de native VLAN aan beide kanten verschilt. Dat komt terug in de logs als `%CDP-4-NATIVE_VLAN_MISMATCH`. Oplossing: dezelfde native VLAN aan beide kanten (zie [studievertraging-access-trunking](studievertraging-access-trunking)).

## Veilig omgaan met de informatie

De buurtabel bevat het IOS-type, de versie en het beheer-IP van buren. Voor een aanvaller is dat waardevol: bekende versies hebben bekende kwetsbaarheden. Gebruik CDP en LLDP daarom alleen waar je het nodig hebt, en zet ze uit op poorten die naar onbekende of gebruikersapparatuur gaan.

## Stap-voor-stap lab (Packet Tracer)

1. Bouw een topologie met twee switches (SW1, SW2) en een router (R1). Verbind SW1 met SW2 op Gig 0/1 en SW1 met R1 op Fas 0/24.
2. Controleer op alle apparaten met `show cdp` of CDP aan staat.
3. Voer op SW1 `show cdp neighbors` uit. Je moet SW2 en R1 zien.
4. Voer `show cdp neighbors detail` uit en noteer het IP-adres van SW2.
5. Zet op SW1 `no cdp enable` op de poort naar R1. Wacht en kijk of R1 verdwijnt uit de buurtabel.
6. Zet het terug. Maak daarna een opzettelijke fout: zet SW2 op een andere native VLAN dan SW1 en lees de melding in de logs.

## Veelgemaakte fouten

- **Alleen naar de buurtabel kijken zonder de link te controleren.** Een `show cdp neighbors` is een momentopname. Controleer ook `show interfaces status`.
- **Denken dat CDP alles ziet.** CDP ziet alleen Cisco-buren en alleen de directe buur.
- **Holdtime verkeerd lezen.** Holdtime is de resterende tijd, niet de totale.
- **CDP uit op één kant zetten en verwachten dat het werkt.** Beide kanten moeten aan.

## Samenhang met andere onderwerpen

- De werking van LLDP en de timers staan in [studievertraging-lldp](studievertraging-lldp).
- Trunk- en access-configuratie staat in [studievertraging-access-trunking](studievertraging-access-trunking).
- VTP-domeinen worden zichtbaar als je weet welke switches aan welke trunk hangen; zie [studievertraging-vtp](studievertraging-vtp).
- De volledige praktijkuitleg van CDP-topologie staat in [cisco-topologie-ontdekken-met-cdp](cisco-topologie-ontdekken-met-cdp).

## Checklist

- [ ] Ik weet het verschil tussen CDP (Cisco, standaard aan) en LLDP (standaard, uit op IOS).
- [ ] Ik kan `show cdp neighbors` en `show lldp neighbors` lezen.
- [ ] Ik controleer bij een ontbrekende buur eerst de fysieke link, daarna het protocol.
- [ ] Ik weet dat CDP aan moet staan aan beide kanten van een link.
- [ ] Ik zet CDP/LLDP uit op gebruikerspoorten.
