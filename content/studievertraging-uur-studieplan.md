---
id: studievertraging-studieplan
title: Studieplan Studievertraging-uur: stap voor stap leren en oefenen (Jip-en-Janneke)
category: studievertraging-uur
subcategory: Studieplan
description: Overzichtelijk stap-voor-stap studieplan in Jip-en-Janneke taal om alle onderwerpen van het studievertraging-uur per categorie te oefenen, van Packet Tracer tot ACL's.
kind: reference
platform: Cisco Packet Tracer en Cisco IOS (Catalyst-switches en routers)
version: Studieplan voor alle 5 categorieën van Studievertraging-uur
difficulty: beginner
tech: [Cisco IOS, Packet Tracer, VLAN, Trunk, VTP, CDP, LLDP, ACL]
tags: [studieplan, jip en janneke, oefenen, stappenplan, beginner, packet tracer, switch, vlan, trunk, vtp, cdp, lldp, acl, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-oefenen-lab, studievertraging-oefenen-basis, studievertraging-oefenen-switching, studievertraging-oefenen-ontdekking, studievertraging-oefenen-beveiliging]
rights: Oefenen in Packet Tracer vereist geen speciale rechten; voer wijzigingen op echte netwerkapparatuur alleen uit met toestemming
status: general
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Hoe werkt dit studieplan?

Netwerken lijken soms één grote bak met moeilijke afkortingen: VLAN, VTP, LLDP, ACL. Dat wordt pas lastig als je alles tegelijk probeert te leren.

Daarom hakken we alles in **5 kleine stappen**, één per categorie. Elke stap is geschreven in **Jip-en-Janneke taal**: korte zinnen, gewone voorbeelden uit het dagelijks leven en kleine oefeningen die je direct in Packet Tracer kunt doen.

> [!TIP] Werk de 5 stappen van boven naar beneden af. Elke stap bouwt verder op de stap ervoor. Begrijp je een stap? Vink hem af en ga pas dan door naar de volgende.

## De 5 stappen op een rij

| Stap | Categorie | Wat leer je (in gewone taal)? | Richtlijn tijd | Oefengids (Jip-en-Janneke) | Uitgebreide uitleg |
|---|---|---|---|---|---|
| 1 | Lab | Apparaten neerzetten, goede kabels kiezen en kijken of het lampje groen wordt | 20–30 min | [Stap 1 oefenen: Lab](studievertraging-oefenen-lab) | [Devices aanmaken](studievertraging-devices-aanmaken) |
| 2 | Basis | Een lege switch een naam, slot op de deur (wachtwoord/SSH) en een adres geven | 30–40 min | [Stap 2 oefenen: Basis](studievertraging-oefenen-basis) | [Basisconfiguratie switch](studievertraging-basisconfiguratie-switch) |
| 3 | Switching | Eén switch opdelen in aparte groepen (VLAN), kabels delen (trunk) en lijsten kopiëren (VTP) | 45–60 min | [Stap 3 oefenen: Switching](studievertraging-oefenen-switching) | [VLAN](studievertraging-vlan), [Access & Trunk](studievertraging-access-trunking), [VTP](studievertraging-vtp) |
| 4 | Ontdekking | Switches laten vertellen wie hun buren zijn zonder onder het bureau te kruipen (CDP en LLDP) | 20–30 min | [Stap 4 oefenen: Ontdekking](studievertraging-oefenen-ontdekking) | [Neighbour discovery](studievertraging-neighbour-discovery), [LLDP](studievertraging-lldp) |
| 5 | Beveiliging | Een uitsmijter bij de deur zetten die bepaalt welk verkeer er wel en niet door mag (ACL) | 45–60 min | [Stap 5 oefenen: Beveiliging](studievertraging-oefenen-beveiliging) | [ACL's uitgelegd](studievertraging-acl) |

## Waarom precies deze volgorde?

1. **Eerst bouwen (Lab).** Je kunt geen switch instellen als de verkeerde kabel erin zit of als je de CLI niet kunt vinden.
2. **Dan de basis (Basis).** Je leert hoe je in een switch komt, hoe je typt zonder vast te lopen en hoe je je werk opslaat.
3. **Daarna verdelen (Switching).** Nu pas ga je kamers maken op je switch (VLAN's), gangen tussen switches aanleggen (trunks) en die kamers automatisch delen (VTP).
4. **Dan rondkijken (Ontdekking).** Zodra je meerdere switches hebt gekoppeld, is het superhandig om te zien welke kabel in welke poort zit met CDP en LLDP.
5. **Als laatste filteren (Beveiliging).** Pas als al het verkeer netjes werkt, ga je met ACL's verkeer tegenhouden of selectief doorlaten.

> [!LET OP] Sla stap 1 en 2 niet over als je nog twijfelt over kabels of `write memory`. De meeste fouten bij VLAN's en ACL's komen stiekem uit een kabel- of opslagfout uit stap 1 of 2.

## Zo oefen je het slimst (per sessie van 30 minuten)

1. **Lees eerst het verhaal (5 min).** Open de oefengids van jouw stap en lees "Waar gaat dit over?" en het korte woordenlijstje.
2. **Doe de oefening zelf na (15 min).** Open Packet Tracer en typ de commando's echt zelf over. Van zelf typen onthoud je drie keer zoveel als van lezen.
3. **Maak bewust één fout (5 min).** Elke oefengids heeft een klein experiment ("maak het stuk en kijk wat er gebeurt"). Zo herken je die fout later op een toets meteen.
4. **Doe de mini-quiz (5 min).** Beantwoord de vragen aan het eind zonder te spieken. Lukt het? Zet een vinkje in de aftekenlijst.

## Jouw voortgang (aftekenlijst)

- [ ] **Stap 1 (Lab):** Ik kan apparaten plaatsen, de juiste kabel kiezen en een PC een IP-adres geven.
- [ ] **Stap 2 (Basis):** Ik kan een switch een naam, wachtwoorden, SSH, een beheer-IP en een default gateway geven en alles opslaan.
- [ ] **Stap 3 (Switching):** Ik snap het verschil tussen een access-poort en een trunk-poort, kan VLAN's maken en weet waarom VTP gevaarlijk kan zijn.
- [ ] **Stap 4 (Ontdekking):** Ik kan met `show cdp neighbors` en `show lldp neighbors` zien welk apparaat aan welke poort hangt.
- [ ] **Stap 5 (Beveiliging):** Ik snap hoe een ACL van boven naar beneden werkt, hoe een wildcardmask werkt en hoe ik een ACL op een interface zet.

## Klaar met alle 5 stappen?

Als je alle 5 vinkjes hebt gezet, kun je de uitgebreide naslagartikelen in deze categorie gebruiken als spiekbriefje bij grotere labs of opdrachten. Begin nu bij [Stap 1 oefenen: Lab](studievertraging-oefenen-lab).
