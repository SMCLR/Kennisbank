---
id: ccna-notitie-dhcp-snooping
title: DHCP Snooping (Layer 2 beveiliging)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe DHCP snooping DHCP-berichten op untrusted poorten filtert, de binding table opbouwt, rate-limiting toepast en omgaat met DHCP Option 82, inclusief de configuratie.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [DHCP snooping, binding table, trusted port, Option 82]
tags: [ccna, cursusnotities, DHCP snooping, DHCP starvation, DHCP poisoning, trusted, untrusted, Option 82]
wp: [B1-K2-W2]
related: [ccna-notitie-dhcp, ccna-notitie-dynamic-arp-inspection, ccna-notitie-port-security, ccna-notitie-security-fundamentals]
rights: Privileged EXEC (enable) en global configuration
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

**DHCP snooping** is een beveiligingsfunctie van switches die DHCP-berichten filtert die op **untrusted** poorten binnenkomen. Alleen DHCP-berichten worden gefilterd; andere berichten worden niet beïnvloed.

- Standaard zijn alle poorten **untrusted**.
- Meestal worden uplink-poorten (naar de DHCP-server of andere switches) als **trusted** ingesteld, en blijven downlink-poorten (naar clients) untrusted.

## Aanvallen op DHCP

### DHCP starvation

- De aanvaller overspoelt de DHCP-server met DHCP Discover-berichten met gespoofte MAC-adressen.
- De DHCP-pool van de doelserver raakt vol.
- Andere apparaten krijgen geen IP-adres meer: een DoS.

### DHCP poisoning (man-in-the-middle)

- Net als bij ARP poisoning kan DHCP poisoning een man-in-the-middle-aanval mogelijk maken.
- Een *spurious* (nep) DHCP-server beantwoordt de DHCP Discover-berichten van clients en wijst IP-adressen toe, maar laat de clients het IP-adres van de nepserver gebruiken als default gateway.
- Clients accepteren meestal de eerste DHCP Offer die ze ontvangen.
- De client stuurt zijn verkeer dus naar de aanvaller in plaats van naar de echte default gateway.
- De aanvaller kan het verkeer bekijken of aanpassen voordat hij het doorstuurt naar de echte default gateway.

## DHCP-berichten

DHCP snooping onderscheidt berichten van DHCP-servers en van DHCP-clients.

| Verstuurd door | Berichten |
|---|---|
| **DHCP-servers** | Offer, ACK, NAK (tegenovergestelde van ACK, wijst een verzoek van de client af) |
| **DHCP-clients** | Discover, Request, Release (meldt de server dat de client het IP-adres niet meer nodig heeft), Decline (wijst het door een server aangeboden IP-adres af) |

## Hoe werkt het?

- Een DHCP-bericht op een **trusted** poort wordt normaal doorgestuurd, zonder inspectie.
- Een DHCP-bericht op een **untrusted** poort wordt geïnspecteerd:
  - Is het een bericht van een DHCP-**server**, dan wordt het verworpen.
  - Is het een bericht van een DHCP-**client**, dan worden deze controles uitgevoerd:
    - **Discover / Request**: controleer of het bron-MAC-adres van het frame overeenkomt met het CHADDR-veld van het DHCP-bericht. Gelijk is doorsturen, ongelijk is verwerpen.
    - **Release / Decline**: controleer of het bron-IP-adres van het pakket en de ontvangende interface overeenkomen met de vermelding in de **DHCP snooping binding table**. Gelijk is doorsturen, ongelijk is verwerpen.
- Als een client succesvol een IP-adres van een server least, wordt een nieuwe vermelding in de **DHCP snooping binding table** gemaakt.

## Configuratie

Voorbeeld met twee switches (SW1 en SW2): de uplinks en de poort naar de DHCP-server (router R1) zijn trusted, de poorten naar de clients blijven untrusted.

```cisco
SW2(config)# ip dhcp snooping
SW2(config)# ip dhcp snooping vlan 1
SW2(config)# interface g0/1
SW2(config-if)# ip dhcp snooping trust
```

```cisco
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 1
SW1(config)# interface g0/1
SW1(config-if)# ip dhcp snooping trust
```

De binding table en de status bekijk je met:

```cisco
SW1# show ip dhcp snooping
SW1# show ip dhcp snooping binding
```

## Rate-limiting

- DHCP snooping kan de **snelheid** beperken waarmee DHCP-berichten een interface binnen mogen komen.
- Overschrijdt de snelheid van DHCP-berichten de ingestelde limiet, dan gaat de interface in `err-disabled`.
- Net als bij port security kan de interface handmatig worden hersteld, of automatisch met `errdisable recovery`.

```cisco
SW1(config)# interface f0/1
SW1(config-if)# ip dhcp snooping limit rate 1
```

> [!INFO] In de praktijk stel je de limiet niet op 1 in, omdat de poort dan direct afsluit. Het voorbeeld laat alleen zien hoe rate-limiting werkt.

Automatisch herstel:

```cisco
SW1(config)# errdisable recovery cause dhcp-rate-limit
```

## DHCP Option 82 (Information Option)

- **Option 82**, ook wel de *DHCP relay agent information option*, is één van de vele DHCP-opties.
- Het geeft extra informatie over welke DHCP relay agent het bericht van de client ontving, op welke interface, in welk VLAN enzovoort.
- DHCP relay agents kunnen Option 82 toevoegen aan berichten die ze doorsturen naar de DHCP-server op afstand.
- Is DHCP snooping ingeschakeld, dan voegen Cisco switches standaard Option 82 toe aan DHCP-berichten die ze van clients ontvangen, ook als de switch zelf geen DHCP relay agent is.
- Standaard verwerpen Cisco switches DHCP-berichten met Option 82 die op een untrusted poort binnenkomen.

Voorbeeld van een probleem:

1. Option 82 wordt uitgeschakeld op SW1, maar niet op SW2.
2. Het verkeer wordt doorgestuurd naar R1 en daar verworpen vanwege "inconsistent relay information". Het pakket bevat Option 82 maar is niet door SW2 verworpen.
3. Wordt Option 82 op beide switches ingeschakeld, dan komt het DHCP Discover-bericht van PC1 via SW1 en SW2 bij R1 aan.
4. R1 antwoordt normaal met een DHCP Offer.

Option 82 uitschakelen op een switch (alleen voor die switch):

```cisco
SW1(config)# no ip dhcp snooping information option
```

Option 82 weer inschakelen (de standaardinstelling) doe je zonder `no`:

```cisco
SW1(config)# ip dhcp snooping information option
```

## Commando-overzicht

| Commando | Functie |
|---|---|
| `ip dhcp snooping` | Schakelt DHCP snooping globaal in |
| `ip dhcp snooping vlan vlan-id` | Schakelt DHCP snooping in voor een VLAN |
| `ip dhcp snooping trust` | Maakt een interface trusted |
| `ip dhcp snooping limit rate aantal` | Stelt de maximale snelheid (berichten per seconde) in |
| `no ip dhcp snooping information option` | Schakelt Option 82 uit |
| `errdisable recovery cause dhcp-rate-limit` | Herstelt automatisch na een rate-limit overschrijding |
| `show ip dhcp snooping` | Toont de DHCP snooping-configuratie |
| `show ip dhcp snooping binding` | Toont de binding table |

## Onthoud

- DHCP snooping filtert alleen DHCP-berichten op untrusted poorten. Standaard is elke poort untrusted.
- Serverberichten (Offer, ACK, NAK) op een untrusted poort worden verworpen.
- Bij Discover en Request wordt het bron-MAC met het CHADDR-veld vergeleken. Bij Release en Decline wordt gecontroleerd tegen de binding table.
- De binding table wordt gevuld bij elke succesvolle lease.
- Rate-limiting zet de interface in err-disabled bij te veel DHCP-berichten.
- Option 82 wordt standaard toegevoegd door de switch en door untrusted poorten verworpen. Gebruik dezelfde instelling op alle switches in het pad.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 50: DHCP snooping, uitleg](https://www.youtube.com/watch?v=qYYeg2kz1yE)
- [Dag 50: lab, DHCP snooping](https://www.youtube.com/watch?v=YMom_e545H4)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
