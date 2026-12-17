---
id: studievertraging-vtp
title: VTP (VLAN Trunking Protocol) uitgelegd: modi, versies en de revisie-valkuil
category: studievertraging-uur
subcategory: Switching
description: Wat VTP doet, welke modi (server, client, transparent, off) er zijn, wat het verschil is tussen de versies, en waarom een verkeerd revisienummer een heel netwerk kan lamleggen.
kind: concept
platform: Cisco IOS op Catalyst-switches (VTP v1, v2, v3); Packet Tracer ondersteunt een deel van VTP
version: VTP v1, v2 en v3; details per versie staan in de tabel
difficulty: gemiddeld
tech: [Cisco IOS, VTP, VLAN, Trunk, Catalyst]
tags: [vtp, vlan trunking protocol, vtp domain, vtp mode, server, client, transparent, off, revisienummer, configuration revision, vtp password, vtp pruning, vtp version 3, vtp primary, trunk, vlan database, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-vlan, studievertraging-access-trunking, cisco-vtp-vlan-trunking-protocol, cisco-vlans-8021q-en-dtp-matrix, vlan-trunking-cisco-ios]
rights: Wijzigen van VTP-instellingen vraagt privileged EXEC; een verkeerde VTP-wijziging op een productienetwerk is een zware fout
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Stel je een school voor met tien switches. Je wilt dat VLAN 10 (docenten) overal bestaat. Zonder VTP maak je VLAN 10 op elke switch apart aan. Met VTP maak je het één keer aan op een switch, en de andere switches leren het vanzelf. VTP is het protocol dat een **VLAN-database over trunks verspreidt**.

Het is handig, maar het is ook gevaarlijk. Dit artikel legt uit wat VTP doet, welke rollen er zijn, en waarom de valkuil met het revisienummer zo beruchte storingen veroorzaakt.

## Kernbegrippen

- **VTP (VLAN Trunking Protocol)**: een Cisco-protocol dat VLAN-informatie uitwisselt tussen switches. De berichten heten **VTP-advertisements** en gaan alleen over **trunk-poorten**. Access-poorten zien ze niet.
- **VTP-domein**: een naam (hoofdlettergevoelig) die bepaalt welke switches bij elkaar horen. Switches met een andere domeinnaam negeren elkaars VTP-berichten.
- **Revisienummer (configuration revision)**: een teller die bij elke wijziging in de VLAN-database omhoog gaat. Een switch accepteert een nieuwe VLAN-database alleen als het revisienummer **hoger** is dan zijn eigen nummer.
- **VTP-wachtwoord**: optioneel. Als het wachtwoord niet klopt, worden de berichten genegeerd.
- **VTP-pruning**: optioneel. Zorgt dat VLAN-verkeer alleen naar switches gaat die dat VLAN echt nodig hebben.

## De modi

| Modus | VLAN's aanmaken/wijzigen | VLAN's leren van anderen | Stuurt VTP-berichten | Gedrag bij ontvangen berichten |
|---|---|---|---|---|
| **Server** (standaard) | Ja | Ja | Ja | Accepteert hogere revisie en werkt bij |
| **Client** | Nee | Ja | Ja (stuurt door) | Accepteert hogere revisie en werkt bij |
| **Transparent** | Ja, alleen lokaal | Nee | Stuurt door (VTPv1/v2) | Negeert de inhoud, slaat niets op voor het domein |
| **Off** | Ja, alleen lokaal | Nee | Nee (VTPv3) | Negeert VTP-berichten |

[!VERIFIEER] Het precieze gedrag van `transparent` en `off` verschilt per VTP-versie en per platform. Controleer altijd met `show vtp status` op het apparaat zelf.

Kern in gewone taal:

- **Server** is de baas van de VLAN-lijst. Wat je hier wijzigt, gaat naar de andere switches.
- **Client** volgt de server. Je kunt hier geen VLAN's wijzigen.
- **Transparent** doet zijn eigen ding. Hij is een doorgeefluik: hij geeft VTP-berichten door, maar leert de VLAN's van anderen niet. Dit is de veilige keuze voor switches die veel VLAN's zelf beheren.

## De versies

| Eigenschap | VTP v1 | VTP v2 | VTP v3 |
|---|---|---|---|
| Consistentiecontrole | Basis | Verbeterd | Verbeterd |
| Token Ring-ondersteuning | Ja | Ja | Nee |
| Extended VLAN's (1006-4094) in de database | Nee | Nee | Ja |
| Primaire server (`vtp primary`) | Nee | Nee | Ja |
| Wachtwoord versleuteld opgeslagen | Nee | Nee | Ja (hash) |
| Off-modus | Nee | Nee | Ja |

[!VERIFIEER] De exacte mogelijkheden per versie en per switchmodel staan in de documentatie van je platform. Voor de studie is het belangrijkste verschil: v3 kent de primaire server en de off-modus, en v1/v2 zien de extended VLAN's niet.

## Configuratie

Eerst de basis op een server-switch:

```cisco change
SW1(config)# vtp domain LAB
SW1(config)# vtp mode server
SW1(config)# vtp password <vtp-geheim>
SW1(config)# vtp version 2
```

Dan de client-switch:

```cisco change
SW2(config)# vtp domain LAB
SW2(config)# vtp mode client
SW2(config)# vtp password <vtp-geheim>
```

Daarna de trunk-poort tussen de switches (zie [studievertraging-access-trunking](studievertraging-access-trunking)):

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# no shutdown
```

Pruning inschakelen (alleen v1/v2):

```cisco change
SW1(config)# vtp pruning
```

VTP v3 met een primaire server:

```cisco change
SW1(config)# vtp version 3
SW1(config)# vtp mode server
SW1(config)# vtp domain LAB
SW1# vtp primary vlan
```

[!LET OP] `vtp primary vlan` is een privileged EXEC-opdracht, geen configuratie-opdracht. Hij maakt deze switch de enige die VLAN's mag wijzigen, zolang de andere switches VTP v3 gebruiken.

## Verificatie

```cisco safe
SW1# show vtp status
SW1# show vtp password
SW1# show vlan brief
SW1# show interfaces trunk
```

Voorbeeld van de belangrijkste regels uit `show vtp status` (`output`):

```text output
VTP Version capable             : 1 to 3
VTP version running             : 2
VTP Domain Name                 : LAB
VTP Operating Mode              : Server
VTP Pruning Mode                : Disabled
VTP V2 Mode                     : Disabled
Configuration Revision          : 4
Number of existing VLANs        : 6
```

Let op: `Configuration Revision` en `Number of existing VLANs` vergelijk je tussen alle switches. Als ze verschillen, synchroniseren de switches niet.

## De revisie-valkuil (de belangrijkste les)

Stel: SW1 (server, revisie 4) heeft VLAN's 10, 20, 30. Je neemt een oude switch SW9 uit de kast. Die zit nog in het domein LAB met een **hogere** revisie (bijvoorbeeld 12), omdat hij vroeger veel wijzigingen heeft gehad. Hij heeft een andere VLAN-lijst, misschien alleen VLAN 99.

Wat gebeurt er als SW9 op het trunk-netwerk verschijnt?

1. SW9 stuurt zijn advertisement (revisie 12).
2. SW1 ziet een hogere revisie en accepteert de database van SW9.
3. SW1 **verwijdert** zijn eigen VLAN's 10, 20 en 30 uit zijn lijst, want die staan niet in de database van SW9.
4. Alle poorten die in VLAN 10, 20 of 30 zaten, gaan naar inactive. Het netwerk ligt eruit.

Dit is de reden waarom VTP in productie vaak bewust **uitgeschakeld of op transparent** staat. In een labopstelling met één domein is dit een goede oefening: je ziet precies hoe de revisie werkt.

[!GEVAAR] Gebruik nooit een gebruikte switch met een onbekende VTP-configuratie in een productienetwerk voordat je hem hebt gereset of op transparent hebt gezet.

Hoe je het revisienummer terugzet (lab, en alleen als je zeker weet wat je doet):

```cisco change
SW9(config)# vtp mode transparent
SW9(config)# exit
SW9# delete flash:vlan.dat
SW9# reload
```

Met `delete flash:vlan.dat` verwijder je de VLAN-database van de switch zelf. Daarna start de switch opnieuw op met een lege database en revisie 0.

[!VERIFIEER] De bestandsnaam van de VLAN-database (`vlan.dat`) en het exacte pad kunnen per platform verschillen. Controleer met `dir flash:`.

## Andere valkuilen

- **Verschillende domeinnamen.** Switches met `LAB` en `lab` (kleine letter) horen niet bij elkaar. Let op hoofdletters.
- **Verschillende wachtwoorden.** Een switch met een ander VTP-wachtwoord negeert de berichten.
- **Geen trunk.** VTP-berichten gaan niet over access-poorten. Zonder trunk leert een switch niets.
- **Verkeerde versie.** Een v3-switch en een v2-switch in hetzelfde domein kunnen elkaar niet goed volgen, afhankelijk van de instellingen.
- **Client die iets probeert te wijzigen.** Een client weigert de VLAN-opdrachten. Dat is correct gedrag, geen fout.
- **Pruning verkeerd begrepen.** Pruning verbetert de verdeling van broadcast en onnodig verkeer, maar het veranderde VLAN-indeling niet. Alleen de VLAN's die je hebt aangemaakt, gaan door.

## Veilig werken in het lab

1. Begin met één server-switch en één client. Laat de VLAN's van de server naar de client gaan.
2. Maak een VLAN op de server en controleer met `show vlan brief` op de client.
3. Verwijder dat VLAN op de server en controleer weer.
4. Oefen het revisie-scenario: zet een tweede switch op een hogere revisie met een andere VLAN-lijst en kijk wat er gebeurt.
5. Zet daarna alles terug met `vtp mode transparent` op alle switches die je niet nodig hebt.

## Samenhang met andere onderwerpen

- VTP werkt alleen via trunks. De trunk-configuratie staat in [studievertraging-access-trunking](studievertraging-access-trunking).
- VLAN's zelf staan in [studievertraging-vlan](studievertraging-vlan). VTP verspreidt die VLAN's, maar maakt ze niet.
- De VTP-details voor de cursus staan ook in [cisco-vtp-vlan-trunking-protocol](cisco-vtp-vlan-trunking-protocol).
- LLDP en CDP laten zien welke switches verbonden zijn, zodat je weet waar je trunk loopt (zie [studievertraging-neighbour-discovery](studievertraging-neighbour-discovery)).

## Checklist

- [ ] Ik weet de vier modi en wat ze wel en niet doen.
- [ ] Ik weet dat het revisienummer het hoogste wint.
- [ ] Ik controleer domein, wachtwoord en versie op alle switches.
- [ ] Ik controleer `show vtp status` op elke switch voordat ik VLAN's wijzig.
- [ ] Ik gebruik transparent of off op switches die ik niet bewust wil laten synchroniseren.
