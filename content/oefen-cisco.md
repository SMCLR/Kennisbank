---
id: oefen-cisco-hostname-banner-basis
title: Oefenopdracht: basisconfiguratie van een Cisco-switch met hostname, banner en beheer-IP
category: oefenopdrachten
subcategory: Basisconfiguratie
description: Oefenopdracht waarin je een nieuwe switch een naam, een waarschuwingsbanner en een beheeradres geeft en de instellingen controleert.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, CLI]
tags: [oefenopdracht, oefening, cisco, hostname, banner, beheer-ip, svi, basisconfiguratie]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-switch met console- of SSH-toegang, Adressenplan met hostnaam en beheer-IP]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je richt een nieuwe switch basis in zodat hij herkenbaar is en op afstand beheerd kan worden.

## De opdracht

1. Geef de switch de naam uit het adresplan.
2. Stel een waarschuwingsbanner in die bij inloggen verschijnt.
3. Maak een SVI met het beheeradres uit het plan en zet de interface aan.
4. Controleer de instellingen met de show-commando's en leg de uitvoer vast.

## Beoordelingscriteria

- De hostname en het beheeradres komen overeen met het plan.
- De banner staat in de running-config.
- Het verslag bevat de uitvoer van de controle.

## Verwachte uitkomst

Een switch met naam, banner en beheeradres en een verslag van de controle.

```cisco safe
show running-config | include hostname|banner
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de namen en adressen uit de opdracht.
---
id: oefen-cisco-wachtwoorden-vty
title: Oefenopdracht: wachtwoorden en VTY-lijnen beveiligen op een Cisco-router
category: oefenopdrachten
subcategory: Basisconfiguratie
description: Oefenopdracht waarin je het privilegeniveau en de VTY-lijnen beveiligt met versleutelde wachtwoorden.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, enable secret, line vty]
tags: [oefenopdracht, oefening, cisco, enable secret, vty, wachtwoord, beveiliging, console]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-router met console- en VTY-lijnen, Telnet- of SSH-client op een Windows 11 client VM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je beveiligt de toegang tot de router zodat alleen bevoegde gebruikers kunnen inloggen.

## De opdracht

1. Stel een versleuteld wachtwoord in voor de privileged EXEC-modus.
2. Zet een wachtwoord op de console- en VTY-lijnen.
3. Test het inloggen via telnet of SSH met het juiste wachtwoord.
4. Beschrijf waarom platte wachtwoorden in de configuratie ongewenst zijn.

## Beoordelingscriteria

- Het enable-wachtwoord staat versleuteld in de configuratie.
- De VTY-lijnen vragen om een wachtwoord.
- De test van het inloggen is vastgelegd.

## Verwachte uitkomst

Een router met beveiligde toegang en een verslag van de test.

```cisco change
enable secret <wachtwoord>
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik nooit een echt wachtwoord in het verslag; noteer alleen dat het is ingesteld.
---
id: oefen-cisco-interface-beschrijving-snelheid
title: Oefenopdracht: interfaces documenteren met een beschrijving en vaste snelheid en duplex
category: oefenopdrachten
subcategory: Basisconfiguratie
description: Oefenopdracht waarin je switchpoorten van een beschrijving voorziet en de snelheid en duplex vastzet.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, interface, description]
tags: [oefenopdracht, oefening, cisco, interface, beschrijving, snelheid, duplex, documentatie]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-switch met een server op een poort, Poortenlijst met beschrijvingen uit de opdracht]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je maakt de poorten van een switch leesbaar en zet snelheid en duplex vast waar dat nodig is.

## De opdracht

1. Geef elke gebruikte poort een beschrijving volgens de opdracht.
2. Zet de snelheid en duplex vast op de poort naar de server.
3. Controleer de instellingen met een show-commando.
4. Leg uit waarom vaste instellingen soms problemen geven bij auto-onderhandeling.

## Beoordelingscriteria

- Elke poort heeft de juiste beschrijving.
- De vaste snelheid en duplex zijn gecontroleerd.
- Het verslag legt de keuze uit.

## Verwachte uitkomst

Een gedocumenteerde switch en een verslag van de controle.

```cisco safe
show interfaces status
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de ondersteunde snelheden van je model.
---
id: oefen-cisco-ssh-inrichten
title: Oefenopdracht: SSH inschakelen op een Cisco-apparaat en telnet uitschakelen
category: oefenopdrachten
subcategory: Basisconfiguratie
description: Oefenopdracht waarin je versleuteld beheer via SSH inricht en onversleuteld telnet uitschakelt.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, SSH, line vty]
tags: [oefenopdracht, oefening, cisco, ssh, telnet, versleuteling, vty, beheer op afstand]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-router of -switch met SSH-ondersteuning, SSH-client zoals PuTTY op een Windows 11 client VM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je zorgt dat het beheer op afstand versleuteld is en dat onversleuteld telnet niet meer kan.

## De opdracht

1. Stel de hostname en het domein in die SSH nodig heeft.
2. Maak een RSA-sleutel aan met de lengte uit de opdracht.
3. Maak een lokale gebruiker en zet de VTY-lijnen op alleen SSH.
4. Test de verbinding via SSH en controleer dat telnet niet werkt.

## Beoordelingscriteria

- SSH werkt en telnet is uitgeschakeld.
- De sleutellengte komt overeen met de opdracht.
- Het verslag beschrijft de test van beide verbindingen.

## Verwachte uitkomst

Een apparaat dat alleen via SSH te beheren is en een verslag van de test.

```cisco change
crypto key generate rsa modulus 2048
```

> [!VERIFIEER] Oefensjabloon zonder bron. Het genereren van een sleutel kan het apparaat even belasten; controleer de opdracht.
---
id: oefen-cisco-vlan-aanmaken-namen
title: Oefenopdracht: VLAN's aanmaken met een naam en de juiste poorten toewijzen
category: oefenopdrachten
subcategory: VLAN en trunk
description: Oefenopdracht waarin je VLAN's aanmaakt, benoemt en toewijst aan access-poorten van een switch.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, VLAN, switchport]
tags: [oefenopdracht, oefening, cisco, vlan, access, switchport, naam, toewijzing]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 1 switch en 2 pc's, VLAN-plan met nummers en namen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je richt VLAN's in en wijst de poorten toe zodat de juiste apparaten in het juiste VLAN zitten.

## De opdracht

1. Maak de VLAN's aan uit het adresplan en geef ze een naam.
2. Zet de poorten in access-modus en wijs ze toe aan het juiste VLAN.
3. Controleer de toewijzingen met een show-commando.
4. Test de bereikbaarheid binnen en buiten het VLAN.

## Beoordelingscriteria

- Elk VLAN heeft de juiste naam en poorten.
- De controle van de toewijzingen is vastgelegd.
- Het verslag beschrijft de test van de bereikbaarheid.

## Verwachte uitkomst

Een switch met VLAN's en een verslag van de toewijzingen.

```cisco safe
show vlan brief
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de VLAN-nummers en namen uit de opdracht.
---
id: oefen-cisco-trunk-dot1q-native
title: Oefenopdracht: een trunk tussen twee switches inrichten met 802.1Q en een gelijk native VLAN
category: oefenopdrachten
subcategory: VLAN en trunk
description: Oefenopdracht waarin je een trunk configureert met vaste modus en een native VLAN dat aan beide kanten gelijk is.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, trunk, 802.1Q]
tags: [oefenopdracht, oefening, cisco, trunk, 802.1q, native vlan, allowed vlan, dtp]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 2 switches en een trunkverbinding, VLAN-plan met toegestane VLAN's en native VLAN]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je maakt een trunk die meerdere VLAN's draagt en controleert dat het native VLAN aan beide kanten gelijk is.

## De opdracht

1. Zet de poort op trunk met vaste modus.
2. Stel het native VLAN in en laat alleen de VLAN's uit de opdracht toe.
3. Controleer de trunk aan beide kanten.
4. Beschrijf wat er gebeurt bij een verschil in native VLAN.

## Beoordelingscriteria

- De trunk staat aan beide kanten in trunk-modus.
- Het native VLAN is gelijk en de toegestane VLAN's zijn juist.
- Het verslag beschrijft het gevolg van een verschil.

## Verwachte uitkomst

Een werkende trunk en een verslag van de controle.

```cisco safe
show interfaces trunk
```

> [!VERIFIEER] Oefensjabloon zonder bron. De uitvoer van show interfaces trunk verschilt per IOS-versie.
---
id: oefen-cisco-router-on-a-stick
title: Oefenopdracht: inter-VLAN-routing met router-on-a-stick en subinterfaces
category: oefenopdrachten
subcategory: VLAN en trunk
description: Oefenopdracht waarin je een router met subinterfaces laat routeren tussen twee VLAN's via één trunk.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, subinterface, dot1Q, inter-VLAN]
tags: [oefenopdracht, oefening, cisco, router on a stick, subinterface, inter-vlan, dot1q, gateway]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 1 router 1 switch en 2 VLAN's, Subinterface-plan met VLAN-nummers en gateway-adressen, Twee pc's één per VLAN]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je laat verkeer tussen twee VLAN's via één fysieke link naar de router gaan.

## De opdracht

1. Zet de router-interface aan zonder adres op het hoofdinterface.
2. Maak een subinterface per VLAN met de juiste encapsulatie en gateway-adres.
3. Zet de switchpoort naar de router op trunk.
4. Test de bereikbaarheid tussen de twee VLAN's.

## Beoordelingscriteria

- Elke subinterface heeft de juiste VLAN en het juiste gateway-adres.
- De test tussen de VLAN's is vastgelegd.
- Het verslag beschrijft het verkeerspad.

## Verwachte uitkomst

Een werkende inter-VLAN-verbinding en een verslag van de test.

```cisco safe
show ip interface brief
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de encapsulatie-opdracht voor je model.
---
id: oefen-cisco-voice-vlan-poort
title: Oefenopdracht: een access-poort met data- en voice-VLAN voor een IP-telefoon inrichten
category: oefenopdrachten
subcategory: VLAN en trunk
description: Oefenopdracht waarin je een poort instelt voor een computer achter een IP-telefoon, met een data-VLAN en een voice-VLAN.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, voice VLAN, access]
tags: [oefenopdracht, oefening, cisco, voice vlan, ip-telefoon, access, data vlan, poort]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-switch met een IP-telefoon en een pc, VLAN-plan met data-VLAN en voice-VLAN]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je richt een poort in voor een IP-telefoon met een computer erachter, zodat beide in een eigen VLAN zitten.

## De opdracht

1. Zet de poort in access-modus met het data-VLAN uit de opdracht.
2. Voeg het voice-VLAN toe volgens de opdracht.
3. Controleer de toewijzing met een show-commando.
4. Beschrijf wat er gebeurt als de telefoon niet wordt herkend.

## Beoordelingscriteria

- Het data- en voice-VLAN staan op de juiste poort.
- De controle is vastgelegd.
- Het verslag beschrijft het gedrag bij een storing.

## Verwachte uitkomst

Een poort met data- en voice-VLAN en een verslag van de controle.

```cisco safe
show interfaces switchport
```

> [!VERIFIEER] Oefensjabloon zonder bron. De voice-VLAN-instelling verschilt per model en software; controleer je handleiding.
---
id: oefen-cisco-statische-route-default
title: Oefenopdracht: een statische route en een standaardroute instellen op een router
category: oefenopdrachten
subcategory: Routing
description: Oefenopdracht waarin je een statische route naar een netwerk en een standaardroute naar internet instelt en de routingtabel controleert.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, ip route, routingtabel]
tags: [oefenopdracht, oefening, cisco, statische route, default route, routingtabel, ip route]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 2 routers en een uplink, Adressenplan met netwerken en next-hop-adressen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je geeft de router de juiste paden naar een ander netwerk en naar het internet.

## De opdracht

1. Stel een statische route in naar het netwerk uit de opdracht via de gegeven next-hop.
2. Stel een standaardroute in naar de uplink.
3. Controleer de routingtabel.
4. Test de bereikbaarheid van beide bestemmingen.

## Beoordelingscriteria

- De routes staan in de routingtabel.
- De bereikbaarheid is getest.
- Het verslag legt het verschil tussen beide routes uit.

## Verwachte uitkomst

Een routingtabel met de gevraagde routes en een verslag van de test.

```cisco safe
show ip route
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de adressen uit de opdracht.
---
id: oefen-cisco-floating-static
title: Oefenopdracht: een floating static route als back-up instellen met een hogere administratieve afstand
category: oefenopdrachten
subcategory: Routing
description: Oefenopdracht waarin je een back-uproute instelt die alleen actief wordt als de primaire route wegvalt.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, floating static, administratieve afstand]
tags: [oefenopdracht, oefening, cisco, floating static, back-up route, administratieve afstand, failover]
labs: [Cisco Packet Tracer (.pkt-bestand), Router met primaire link en back-uplink, Adressenplan met primaire en back-up next-hop]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je zorgt dat verkeer via een back-uplink loopt zodra de primaire link niet meer werkt.

## De opdracht

1. Stel de primaire statische route in met de standaardafstand.
2. Stel een tweede route in met een hogere afstand via de back-uplink.
3. Controleer welke route actief is.
4. Simuleer een uitval van de primaire link en controleer de wissel.

## Beoordelingscriteria

- De back-uproute wordt alleen gebruikt bij uitval.
- De wissel is getest en vastgelegd.
- Het verslag beschrijft de administratieve afstanden.

## Verwachte uitkomst

Een werkende back-uproute en een verslag van de wissel.

```cisco safe
show ip route static
```

> [!VERIFIEER] Oefensjabloon zonder bron. Een uitval simuleren kan verbindingen verstoren; doe dit alleen in de oefenopstelling.
---
id: oefen-cisco-ospf-basis-buren
title: Oefenopdracht: OSPF inschakelen op drie routers en de buren en routes controleren
category: oefenopdrachten
subcategory: Routing
description: Oefenopdracht waarin je OSPF op een klein netwerk activeert en controleert of de buurrelaties en routes kloppen.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, OSPF, router-id]
tags: [oefenopdracht, oefening, cisco, ospf, buren, router-id, routing, area 0]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 3 routers, Router-id-plan en adressenplan voor area 0]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je laat drie routers dynamisch routes uitwisselen met OSPF en controleert de buurrelaties.

## De opdracht

1. Stel per router een vast router-id in volgens het plan.
2. Activeer OSPF in area 0 op de juiste netwerken.
3. Controleer de buren en de routingtabel.
4. Beschrijf wat je doet als een buurrelatie niet tot stand komt.

## Beoordelingscriteria

- Elke router heeft het juiste router-id en de juiste buren.
- De routes van de andere routers staan in de tabel.
- Het verslag beschrijft de controle.

## Verwachte uitkomst

Een werkend OSPF-netwerk en een verslag van de buurrelaties.

```cisco safe
show ip ospf neighbor
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de netwerkinstellingen die de buurrelatie blokkeren, zoals een verschil in subnetmasker.
---
id: oefen-cisco-spanning-tree-root
title: Oefenopdracht: een root bridge kiezen met Spanning Tree-prioriteit en de poortrollen controleren
category: oefenopdrachten
subcategory: Routing
description: Oefenopdracht waarin je met de bridge-prioriteit bepaalt welke switch root bridge wordt en de poortstatus controleert.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, Spanning Tree, RSTP]
tags: [oefenopdracht, oefening, cisco, spanning tree, root bridge, prioriteit, rstp, poortrol]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 3 switches en redundante verbindingen, Plan met gewenste root bridge en prioriteit]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je bepaalt welke switch root bridge is en controleert of de poorten de juiste rol hebben.

## De opdracht

1. Controleer de huidige root bridge.
2. Zet de prioriteit van de gewenste switch lager volgens het plan.
3. Controleer de root bridge en de poortrollen opnieuw.
4. Beschrijf waarom de root bridge een keuze is en geen toeval.

## Beoordelingscriteria

- De gewenste switch is root bridge na de wijziging.
- De poortrollen zijn gecontroleerd.
- Het verslag legt de keuze uit.

## Verwachte uitkomst

Een switch die root bridge is en een verslag van de controle.

```cisco safe
show spanning-tree
```

> [!VERIFIEER] Oefensjabloon zonder bron. De prioriteit verandert alleen in stappen van 4096; controleer de waarde.
---
id: oefen-cisco-etherchannel-lacp
title: Oefenopdracht: twee links bundelen met EtherChannel via LACP
category: oefenopdrachten
subcategory: Routing
description: Oefenopdracht waarin je twee fysieke links tot één logische link bundelt en de status van de bundel controleert.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, EtherChannel, LACP]
tags: [oefenopdracht, oefening, cisco, etherchannel, lacp, port-channel, bundel, redundantie]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 2 switches en 2 parallelle links, Plan met poortnummers voor de port-channel]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je bundelt twee links voor meer bandbreedte en redundantie en controleert de status van de bundel.

## De opdracht

1. Zet beide poorten in dezelfde modus en met dezelfde instellingen.
2. Maak de port-channel aan met LACP.
3. Controleer de status van de bundel en de leden.
4. Beschrijf wat er gebeurt als één link uitvalt.

## Beoordelingscriteria

- Beide poorten zijn lid van dezelfde bundel.
- De status van de bundel is gecontroleerd.
- Het verslag beschrijft het gedrag bij uitval.

## Verwachte uitkomst

Een werkende bundel en een verslag van de controle.

```cisco safe
show etherchannel summary
```

> [!VERIFIEER] Oefensjabloon zonder bron. Beide kanten van de bundel moeten dezelfde configuratie hebben.
---
id: oefen-cisco-acl-standaard-host
title: Oefenopdracht: een standaard ACL schrijven die één subnet toegang geeft tot de beheerinterface
category: oefenopdrachten
subcategory: ACL en beveiliging
description: Oefenopdracht waarin je een genummerde standaard ACL schrijft en koppelt aan de VTY-lijnen om beheer tot één subnet te beperken.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, standard ACL, access-class]
tags: [oefenopdracht, oefening, cisco, acl, standaard, access-class, vty, subnet]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-router met VTY-toegang, Beheerplan met het toegestane subnet, Pc's binnen en buiten het subnet]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je beperkt het beheer op afstand tot één subnet met een standaard ACL.

## De opdracht

1. Schrijf de standaard ACL met het subnet uit het beheerplan.
2. Eindig de ACL met de impliciete weigering en controleer de volgorde.
3. Koppel de ACL met access-class aan de VTY-lijnen.
4. Test de verbinding vanaf binnen en buiten het subnet.

## Beoordelingscriteria

- De ACL staat aan de VTY-lijnen gekoppeld.
- De test binnen en buiten het subnet is vastgelegd.
- Het verslag beschrijft de impliciete weigering.

## Verwachte uitkomst

Een beveiligd beheerpad en een verslag van de test.

```cisco change
access-list 10 permit 10.10.10.0 0.0.0.255
```

> [!VERIFIEER] Oefensjabloon zonder bron. Let op: een verkeerde ACL op de VTY-lijnen kan je eigen toegang blokkeren; houd een consolesessie open.
---
id: oefen-cisco-acl-uitgebreid-poort
title: Oefenopdracht: een uitgebreide ACL die alleen webverkeer naar één server toestaat
category: oefenopdrachten
subcategory: ACL en beveiliging
description: Oefenopdracht waarin je een uitgebreide ACL schrijft met bron, bestemming en poort en de regel op de juiste interface toepast.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, extended ACL, wildcard mask]
tags: [oefenopdracht, oefening, cisco, acl, uitgebreid, poort, wildcard, webverkeer]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met router webserver en pc, Lijst met bron- bestemmings- en poortgegevens]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je laat alleen webverkeer naar één server toe en blokkeert de rest van het verkeer naar die server.

## De opdracht

1. Schrijf een uitgebreide ACL met bron, bestemming en poort uit de opdracht.
2. Zet de ACL op de juiste interface in de juiste richting.
3. Test webverkeer naar de server en een andere poort.
4. Controleer de tellers van de ACL.

## Beoordelingscriteria

- De ACL staat op de juiste interface en richting.
- Beide tests zijn vastgelegd.
- Het verslag beschrijft de volgorde van de regels.

## Verwachte uitkomst

Een werkende uitgebreide ACL en een verslag van de tests.

```cisco safe
show access-lists
```

> [!VERIFIEER] Oefensjabloon zonder bron. Let op de richting: in of out bepaalt wat de ACL ziet.
---
id: oefen-cisco-ipv6-acl-basis
title: Oefenopdracht: een IPv6-ACL toepassen om verkeer naar een subnet te beperken
category: oefenopdrachten
subcategory: ACL en beveiliging
description: Oefenopdracht waarin je een IPv6-ACL schrijft en toepast en het verschil met een IPv4-ACL beschrijft.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, IPv6, ipv6 access-list]
tags: [oefenopdracht, oefening, cisco, ipv6, acl, subnet, beperken, interface]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-router met IPv6-ondersteuning, IPv6-adressenplan van het te beperken subnet]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je past filtering toe op IPv6-verkeer en begrijpt waarom IPv6 een eigen ACL-syntaxis heeft.

## De opdracht

1. Maak een IPv6-ACL die het verkeer uit de opdracht blokkeert.
2. Pas de ACL toe op de juiste interface.
3. Controleer de werking met een show-commando.
4. Beschrijf het verschil met een IPv4-ACL.

## Beoordelingscriteria

- De IPv6-ACL is juist toegepast.
- De controle is vastgelegd.
- Het verschil met IPv4 is juist beschreven.

## Verwachte uitkomst

Een IPv6-ACL op de interface en een verslag van de controle.

```cisco safe
show ipv6 access-list
```

> [!VERIFIEER] Oefensjabloon zonder bron. IPv6-ACL's hebben een impliciete permit voor neighbor discovery; controleer dit in de documentatie van je model.
---
id: oefen-cisco-port-security-sticky
title: Oefenopdracht: port security instellen met een maximaal aantal MAC-adressen per poort
category: oefenopdrachten
subcategory: ACL en beveiliging
description: Oefenopdracht waarin je een switchpoort beperkt tot een vast aantal MAC-adressen en het gedrag bij een overschrijding test.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, port security, sticky MAC]
tags: [oefenopdracht, oefening, cisco, port security, sticky, mac-adres, maximum, violation]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-switch met een pc en een tweede apparaat, Plan met het maximum aantal MAC-adressen per poort]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je beperkt het aantal apparaten per poort en test wat er gebeurt bij een vreemd apparaat.

## De opdracht

1. Zet port security aan op de poort uit de opdracht.
2. Stel het maximale aantal MAC-adressen in en kies sticky-leren.
3. Koppel een tweede apparaat aan en controleer de actie bij overschrijding.
4. Leg vast welke violation-modus je kiest en waarom.

## Beoordelingscriteria

- Port security staat aan met het juiste maximum.
- De test bij overschrijding is vastgelegd.
- Het verslag legt de violation-modus uit.

## Verwachte uitkomst

Een beveiligde poort en een verslag van de test.

```cisco safe
show port-security interface gigabitEthernet 0/1
```

> [!VERIFIEER] Oefensjabloon zonder bron. Een violation-modus shutdown zet de poort uit; kies de modus bewust.
---
id: oefen-cisco-nat-pat-overload
title: Oefenopdracht: PAT instellen zodat meerdere interne apparaten één publiek adres delen
category: oefenopdrachten
subcategory: ACL en beveiliging
description: Oefenopdracht waarin je overload-NAT instelt met een ACL die de interne adressen selecteert en de vertaling controleert.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, NAT, PAT, overload]
tags: [oefenopdracht, oefening, cisco, nat, pat, overload, publiek adres, vertaling]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met router interne pc's en een server als internetdoel, Adressenplan met binnen- en buitenadressen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je laat interne apparaten met één publiek adres naar internet en controleert de vertalingen.

## De opdracht

1. Markeer de binnen- en buiteninterface voor NAT.
2. Maak een ACL die de interne adressen uit de opdracht selecteert.
3. Stel overload-NAT in op de buitenkant.
4. Controleer de vertalingen en test het verkeer vanaf een intern apparaat.

## Beoordelingscriteria

- De binnen- en buitenkant zijn juist gemarkeerd.
- De vertalingen zijn gecontroleerd.
- Het verslag legt de rol van de poortnummers uit.

## Verwachte uitkomst

Een werkende PAT-configuratie en een verslag van de vertalingen.

```cisco safe
show ip nat translations
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de adressen uit de opdracht; controleer de NAT-syntaxis voor je model.
---
id: oefen-cisco-show-interface-storing
title: Oefenopdracht: een interface met fouten onderzoeken met show-commando's en de oorzaak verklaren
category: oefenopdrachten
subcategory: Troubleshooting en show-commando's
description: Oefenopdracht waarin je met show-commando's een poort met fouten onderzoekt en een oorzaak beschrijft.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, show interfaces, troubleshooting]
tags: [oefenopdracht, oefening, cisco, show interfaces, fouten, troubleshooting, duplex, crc]
labs: [Cisco Packet Tracer (.pkt-bestand) of echte Cisco-switch, Switch met een poort die fouten geeft, Terminal met toegang tot de CLI]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je onderzoekt een poort met fouten systematisch en verklaart de oorzaak aan de hand van de tellers.

## De opdracht

1. Bekijk de status en de snelheid van de poort.
2. Bekijk de foutentellers zoals CRC en input errors.
3. Vergelijk de tellers na een korte periode.
4. Verklaar de waarschijnlijke oorzaak en doe een voorstel.

## Beoordelingscriteria

- De tellers zijn juist gelezen en vergeleken.
- De oorzaak is onderbouwd met de tellers.
- Het voorstel is concreet.

## Verwachte uitkomst

Een verslag met de tellers en een verklaring van de oorzaak.

```cisco safe
show interfaces gigabitEthernet 0/1
```

> [!VERIFIEER] Oefensjabloon zonder bron. De tellers worden na een reset opnieuw geteld; gebruik een vaste periode.
---
id: oefen-cisco-show-ip-route-controle
title: Oefenopdracht: waarom een pakket niet aankomt onderzoeken met de routingtabel en ping
category: oefenopdrachten
subcategory: Troubleshooting en show-commando's
description: Oefenopdracht waarin je de routingtabel en de bereikbaarheid van een bestemming controleert om een routeringsfout op te sporen.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, show ip route, ping, traceroute]
tags: [oefenopdracht, oefening, cisco, routingtabel, ping, traceroute, storing, bereikbaarheid]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met meerdere routers en een storing, Pc of router om ping en traceroute uit te voeren]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je zoekt systematisch waarom een bestemming niet bereikbaar is en laat zien waar het pakket stopt.

## De opdracht

1. Controleer of de bestemming in de routingtabel staat.
2. Ping de bestemming en noteer het resultaat.
3. Gebruik traceroute om de route te volgen tot het punt waar het stopt.
4. Beschrijf de oorzaak en de correctie.

## Beoordelingscriteria

- De routingtabel is gecontroleerd op de bestemming.
- De test met ping en traceroute is vastgelegd.
- De oorzaak is juist aangewezen.

## Verwachte uitkomst

Een verslag met de test en de oorzaak.

```cisco safe
traceroute 10.20.30.1
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de adressen uit de oefenopstelling.
---
id: oefen-cisco-logging-syslog-config
title: Oefenopdracht: logmeldingen naar een syslog-server sturen en de ernst beperken
category: oefenopdrachten
subcategory: Troubleshooting en show-commando's
description: Oefenopdracht waarin je een syslog-server instelt, de ernst van meldingen bepaalt en de instelling controleert.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, syslog, logging]
tags: [oefenopdracht, oefening, cisco, syslog, logging, ernst, server, meldingen]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-router of -switch met syslog-ondersteuning, Syslog-server in een Ubuntu Server 22.04 VM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je stuurt logmeldingen naar een centrale server en beperkt ze tot de ernst die de opdracht vraagt.

## De opdracht

1. Stel het adres van de syslog-server in.
2. Kies het niveau van de meldingen volgens de opdracht.
3. Genereer een testmelding en controleer die op de server.
4. Beschrijf waarom een te laag niveau te veel ruis geeft.

## Beoordelingscriteria

- De server ontvangt de meldingen.
- Het niveau komt overeen met de opdracht.
- Het verslag bevat de testmelding.

## Verwachte uitkomst

Een werkende logketen en een verslag van de test.

```cisco safe
show logging
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de niveaus en de syntaxis voor je model.
---
id: oefen-cisco-config-opslaan-backup
title: Oefenopdracht: de running-config opslaan, een back-up maken en het verschil controleren
category: oefenopdrachten
subcategory: Troubleshooting en show-commando's
description: Oefenopdracht waarin je de configuratie opslaat, een back-up maakt en wijzigingen na een aanpassing vergelijkt.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, write memory, running-config, startup-config]
tags: [oefenopdracht, oefening, cisco, running-config, startup-config, back-up, vergelijken, wijziging]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-router of -switch met een configuratie, TFTP-server of back-upmap buiten het apparaat]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je bewaart de configuratie en legt een back-up vast zodat je wijzigingen kunt terugvinden.

## De opdracht

1. Bekijk het verschil tussen running-config en startup-config.
2. Sla de configuratie op.
3. Maak een back-up van de configuratie en bewaar die buiten het apparaat.
4. Maak een wijziging, vergelijk de configuratie en herstel de oude waarde.

## Beoordelingscriteria

- De configuratie is opgeslagen en de back-up is bewaard.
- Het verschil is zichtbaar en gecontroleerd.
- Het verslag beschrijft het herstel.

## Verwachte uitkomst

Een opgeslagen configuratie en een verslag van de back-up en het verschil.

```cisco safe
show running-config
```

```cisco change
write memory
```

> [!VERIFIEER] Oefensjabloon zonder bron. Een back-up van de configuratie kan wachtwoorden bevatten; bewaar die veilig.
