---
id: oefen-net-subnet-24
title: "Oefenopdracht: Subnetten berekenen met een /24-netwerk"
category: oefenopdrachten
subcategory: IP-adressering en subnetten
description: Leer uit een /24-adres het subnetmasker, het netwerkadres, het broadcastadres en het aantal bruikbare hosts bepalen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Rekenmachine]
tags: [oefenopdracht, oefening, subnetten, CIDR, subnetmasker, IPv4, hosts]
labs: [Rekenmachine of papier voor binaire berekening, Adres 192.168.10.57/24 uit de opdracht]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert uit een IPv4-adres in /24-notatie het subnetmasker, het netwerkadres en het broadcastadres bepalen. Daarna reken je het aantal bruikbare hosts uit.

## De opdracht
1. Schrijf het adres 192.168.10.57/24 op en zet het subnetmasker om naar binaire vorm.
2. Bepaal het netwerkadres door het IP-adres en het masker bit voor bit te combineren met een EN-bewerking.
3. Bereken het broadcastadres. Dat is het laatste adres van het subnet.
4. Tel het aantal bruikbare hosts: 2 tot de macht (32 min 24), min 2.

## Beoordelingscriteria
- Het subnetmasker is 255.255.255.0, en je kunt uitleggen waarom.
- Het netwerkadres is 192.168.10.0 en het broadcastadres is 192.168.10.255.
- Je komt uit op 254 bruikbare hosts en controleert dit met een tweede berekening.

## Verwachte uitkomst
Je kunt bij elk /24-netwerk binnen een paar minuten het netwerkadres, het broadcastadres en het aantal hosts noemen, zonder hulpmiddel.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-cidr-hosts
title: "Oefenopdracht: Aantal hosts bepalen bij CIDR-notatie"
category: oefenopdrachten
subcategory: IP-adressering en subnetten
description: Bereken het aantal bruikbare hosts voor de prefixlengtes /26 tot en met /30 en kies het juiste subnet voor een gegeven aantal apparaten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Rekenmachine]
tags: [oefenopdracht, oefening, CIDR, subnetmasker, hosts, prefixlengte, IPv4]
labs: [Rekenmachine of rekenblad, Tabel met prefixlengtes /26 tot /30]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het verband tussen de prefixlengte en het aantal adressen in een subnet. Je past dat toe op de prefixlengtes /26 tot en met /30.

## De opdracht
1. Maak een tabel met vijf rijen: /26, /27, /28, /29 en /30.
2. Bereken per rij het aantal adressen: 2 tot de macht (32 min de prefixlengte).
3. Trek per rij 2 af, omdat het netwerkadres en het broadcastadres niet bruikbaar zijn.
4. Kies voor een kantoor met 20 apparaten het kleinste subnet dat genoeg hosts biedt, en motiveer je keuze.

## Beoordelingscriteria
- Je tabel bevat per prefixlengte het juiste totaal aantal adressen.
- Je trekt voor elke rij de twee gereserveerde adressen af.
- Je kiest voor de kantoorcasus /27 en legt uit waarom /28 te klein is.

## Verwachte uitkomst
Je hebt een overzicht van de vijf prefixlengtes met hun aantal hosts. Je kunt daarmee een subnet kiezen voor een gegeven aantal apparaten.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-privaat-ip
title: "Oefenopdracht: Privé-IP-adressen herkennen en indelen"
category: oefenopdrachten
subcategory: IP-adressering en subnetten
description: Herken de privé-adresbereiken uit RFC 1918 en leg uit waarom deze adressen niet direct op het internet worden gerouteerd.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Rekenmachine]
tags: [oefenopdracht, oefening, privé-IP, RFC 1918, NAT, IPv4, adresbereik]
labs: [Lijst met de vier IP-adressen uit de opdracht, Overzicht van de RFC 1918-bereiken]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de drie privé-adresbereiken uit RFC 1918 herkennen. Ook leer je waarom een router deze adressen niet doorstuurt naar het internet.

## De opdracht
1. Noteer de drie privébereiken: 10.0.0.0/8, 172.16.0.0/12 en 192.168.0.0/16.
2. Beoordeel de adressen 10.20.30.40, 172.31.5.9, 172.32.1.1 en 192.169.0.1. Welke zijn privé en welke zijn publiek?
3. Leg in één of twee zinnen uit wat NAT doet en waarom het privé-adressen mogelijk maakt op internet.
4. Kies voor een nieuw kantoornetwerk een privébereik en beschrijf waarom je dat bereik kiest.

## Beoordelingscriteria
- Je noemt alle drie de privébereiken met hun juiste grenzen.
- Je herkent 10.20.30.40 en 172.31.5.9 als privé, en 172.32.1.1 en 192.169.0.1 als publiek.
- Je beschrijft NAT correct in maximaal twee zinnen.

## Verwachte uitkomst
Je kunt bij een willekeurig IPv4-adres bepalen of het privé is. Je kunt ook een privébereik kiezen voor een eigen netwerk.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-statisch-ip
title: "Oefenopdracht: Statisch IP-adres instellen op Windows"
category: oefenopdrachten
subcategory: IP-adressering en subnetten
description: Stel op een Windows-pc handmatig een IP-adres, subnetmasker, gateway en DNS-server in en controleer of de nieuwe waarden actief zijn.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows-instellingen, ipconfig]
tags: [oefenopdracht, oefening, statisch IP-adres, DHCP, gateway, DNS, netwerkinstellingen]
labs: [Windows 11 client VM met netwerkadapter, Netwerk met een gateway en een DNS-server, Genoteerde oude netwerkinstellingen van de pc]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een pc handmatig een vast IP-adres geven. Daarna controleer je of de instellingen zijn overgenomen en of de gateway bereikbaar is.

## De opdracht
1. Lees met ipconfig /all het huidige IP-adres, het masker, de gateway en de DNS-server af en noteer ze. Dit heb je nodig om later terug te schakelen.
2. Open Instellingen, ga naar Netwerk en internet, kies de adapter en zet IPv4 op handmatig.
3. Vul een vrij adres binnen het subnet van de gateway in, samen met het masker, de gateway en de DNS-server.
4. Controleer met ipconfig /all of de nieuwe waarden actief zijn, en test met ping naar de gateway.

```cmd safe
ipconfig /all
```

## Beoordelingscriteria
- Het ingestelde adres ligt binnen het subnet van de gateway.
- Je hebt de oude waarden genoteerd, zodat je de instelling kunt terugzetten.
- De ping naar de gateway slaagt.

## Verwachte uitkomst
De pc gebruikt het handmatig ingestelde adres en bereikt de gateway. Je weet ook hoe je terugschakelt naar DHCP.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-vlan-aanmaken
title: "Oefenopdracht: VLAN aanmaken en poorten toewijzen"
category: oefenopdrachten
subcategory: Switching en VLAN's
description: Maak op een Cisco-switch een VLAN aan, geef het een naam en wijs twee switchpoorten toe als access-poort in dat VLAN.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS]
tags: [oefenopdracht, oefening, VLAN, access-poort, switchpoort, Cisco, broadcastdomein, switching]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 1 switch en 2 pc's]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je maakt een VLAN aan en wijst switchpoorten toe aan dat VLAN. Zo begrijp je hoe een switch verkeer scheidt in aparte broadcastdomeinen.

## De opdracht
1. Maak op de switch VLAN 20 aan met de naam Personeel.
2. Zet de poorten Fa0/1 en Fa0/2 in de modus access.
3. Wijs beide poorten toe aan VLAN 20.
4. Controleer het resultaat met de opdracht show vlan brief.

```cisco safe
show vlan brief
```

## Beoordelingscriteria
- VLAN 20 staat in de lijst met de naam Personeel.
- Fa0/1 en Fa0/2 horen bij VLAN 20 en niet bij VLAN 1.
- Je legt uit waarom een access-poort maar één VLAN draagt.

## Verwachte uitkomst
De switch toont VLAN 20 met de twee poorten erin. Verkeer van die poorten blijft binnen VLAN 20.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-trunk
title: "Oefenopdracht: Trunkpoort tussen twee switches inrichten"
category: oefenopdrachten
subcategory: Switching en VLAN's
description: Richt een trunkverbinding tussen twee switches in met 802.1Q en controleer welke VLAN's over de verbinding mogen.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS]
tags: [oefenopdracht, oefening, trunk, 802.1Q, native VLAN, uplink, VLAN-tagging, switching]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 2 switches en een uplink Gi0/1]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je zet een uplink om in een trunk, zodat meerdere VLAN's over één kabel gaan. Je controleert ook welk native VLAN wordt gebruikt.

## De opdracht
1. Zet op poort Gi0/1 van beide switches de modus trunk aan met switchport mode trunk.
2. Stel de encapsulatie in op 802.1Q, alleen als je switch dit vereist.
3. Beperk de toegestane VLAN's met switchport trunk allowed vlan 10,20.
4. Controleer met show interfaces trunk of de poort in trunk-modus staat en welk native VLAN gebruikt wordt.

```cisco safe
show interfaces trunk
```

## Beoordelingscriteria
- Beide kanten van de verbinding staan in trunk-modus.
- Alleen VLAN 10 en VLAN 20 staan in de lijst met toegestane VLAN's.
- Je noemt het native VLAN en legt uit waarom het op beide kanten gelijk moet zijn.

## Verwachte uitkomst
De uplink draagt VLAN 10 en VLAN 20 getagd. De uitvoer van show interfaces trunk toont beide VLAN's als actief.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-mac-tabel
title: "Oefenopdracht: MAC-adrestabel van een switch uitlezen"
category: oefenopdrachten
subcategory: Switching en VLAN's
description: Lees de MAC-adrestabel van een switch uit en koppel de geleerde adressen aan de juiste switchpoorten.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS]
tags: [oefenopdracht, oefening, MAC-adres, MAC-adrestabel, switch, leren, poort, Ethernet]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 1 switch en 2 pc's, Windows 11 client VM om te pingen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je ziet hoe een switch leert welk MAC-adres achter welke poort zit. Dat is de basis van elke switch-werking.

## De opdracht
1. Verbind twee pc's met verschillende poorten van dezelfde switch, en laat ze elkaar pingen.
2. Lees de MAC-adrestabel uit met show mac address-table.
3. Noteer per MAC-adres de bijbehorende poort en het VLAN.
4. Verklaar waarom de switch een adres pas leert nadat er verkeer van dat apparaat is geweest.

```cisco safe
show mac address-table
```

## Beoordelingscriteria
- Je vindt de MAC-adressen van beide pc's in de tabel.
- Je koppelt elk adres aan de juiste poort.
- Je legt uit wat dynamisch leren is en wanneer een entry verloopt.

## Verwachte uitkomst
Je kunt bij elk MAC-adres aangeven op welke switchpoort het apparaat zit.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-vlan-scheiden
title: "Oefenopdracht: Gasten- en personeelsnetwerk scheiden met VLAN's"
category: oefenopdrachten
subcategory: Switching en VLAN's
description: Ontwerp op één switch een scheiding tussen een gastennetwerk en een personeelsnetwerk met twee VLAN's en beschrijf de toegestane verkeersstromen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerkdiagram]
tags: [oefenopdracht, oefening, gastennetwerk, personeel, VLAN-ontwerp, segmentatie, broadcast, veiligheid]
labs: [Cisco Packet Tracer (.pkt-bestand) of schetsprogramma, Plan met VLAN 10 en VLAN 30 en subnetten, Lijst met vier apparaten voor het schema]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je ontwerpt een netwerk waarin gasten en personeel gescheiden verkeer gebruiken. Je beschrijft ook welk verkeer tussen de twee VLAN's wel en niet mag.

## De opdracht
1. Teken een eenvoudig schema met één switch, één router en vier apparaten: twee voor personeel en twee voor gasten.
2. Kies VLAN 10 voor personeel en VLAN 30 voor gasten, en noteer voor elk VLAN een eigen subnet.
3. Geef per switchpoort aan in welk VLAN de poort hoort.
4. Beschrijf welk verkeer tussen de twee VLAN's wel en niet is toegestaan, en waarom.

## Beoordelingscriteria
- Elk apparaat staat in het juiste VLAN, en elk VLAN heeft een eigen subnet.
- Het schema toont de poorten van de switch en de verbinding naar de router.
- Je beschrijft dat gastenverkeer het personeelsnetwerk niet mag bereiken.

## Verwachte uitkomst
Je hebt een schema waarin twee gescheiden netwerken op één switch werken, met duidelijke regels voor het verkeer tussen beide.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-default-route
title: "Oefenopdracht: Standaardroute instellen op een router"
category: oefenopdrachten
subcategory: Routing
description: Stel een standaardroute in op een router, zodat al het verkeer naar onbekende netwerken naar de provider wordt gestuurd.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS]
tags: [oefenopdracht, oefening, standaardroute, default gateway, routing, next hop, router, routetabel]
labs: [Cisco Packet Tracer (.pkt-bestand), Router met uplink naar een provider op 203.0.113.1, Windows 11 client VM om extern te pingen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je zet een standaardroute neer, zodat de router weet waar verkeer voor onbekende bestemmingen heen moet. Je controleert dit in de routetabel.

## De opdracht
1. Noteer het IP-adres van de volgende hop richting de provider, bijvoorbeeld 203.0.113.1.
2. Voeg op de router een standaardroute toe met ip route 0.0.0.0 0.0.0.0 203.0.113.1.
3. Controleer met show ip route of de regel met S* aanwezig is.
4. Test vanaf een pc met een ping naar een extern IP-adres.

```cisco safe
show ip route
```

## Beoordelingscriteria
- De route 0.0.0.0/0 staat in de routetabel met de juiste volgende hop.
- Je kunt uitleggen waarom 0.0.0.0 0.0.0.0 een standaardroute is.
- De ping naar het externe adres slaagt, of je hebt uitgezocht waarom niet.

## Verwachte uitkomst
De router stuurt verkeer voor onbekende bestemmingen naar de provider. De uitvoer van show ip route toont de standaardroute.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-statische-route
title: "Oefenopdracht: Statische route toevoegen aan de routetabel"
category: oefenopdrachten
subcategory: Routing
description: Voeg een statische route toe naar een netwerk dat niet direct is aangesloten en controleer of de route in de routetabel verschijnt.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS]
tags: [oefenopdracht, oefening, statische route, netwerkbereik, subnetmasker, next hop, routetabel, administratieve afstand]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met router A router B en een gedeeld segment, Adressenplan met 10.10.0.0/16 en next-hop 192.168.1.2]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een route handmatig invoeren naar een netwerk dat achter een andere router ligt. Je past daarbij het juiste subnetmasker toe.

## De opdracht
1. Het netwerk 10.10.0.0/16 ligt achter router B. Het volgende hop-adres op het gedeelde segment is 192.168.1.2.
2. Voer op router A de opdracht ip route 10.10.0.0 255.255.0.0 192.168.1.2 in.
3. Controleer de routetabel met show ip route static.
4. Verwijder de route met no ip route 10.10.0.0 255.255.0.0 192.168.1.2 en noem één reden waarom je een statische route kiest in plaats van dynamische routing.

```cisco safe
show ip route static
```

## Beoordelingscriteria
- De route naar 10.10.0.0/16 staat in de tabel met de juiste volgende hop.
- Je gebruikt het subnetmasker 255.255.0.0 in de opdracht.
- Je noemt minstens één geschikte reden voor een statische route, zoals een klein netwerk met weinig wijzigingen.

## Verwachte uitkomst
Router A kent het netwerk 10.10.0.0/16 en stuurt verkeer naar het juiste volgende hop.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-routetabel-lezen
title: "Oefenopdracht: Routetabel van een Windows-pc lezen"
category: oefenopdrachten
subcategory: Routing
description: Lees de IPv4-routetabel van een Windows-pc uit en leg uit welke route het verkeer naar internet en naar het eigen subnet kiest.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [route print, opdrachtprompt]
tags: [oefenopdracht, oefening, routetabel, standaardgateway, metric, netwerkinterface, Windows, route]
labs: [Windows 11 client VM, Pc met een actieve netwerkverbinding]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de routetabel van een pc lezen. Je weet daarna welke regel het verkeer volgt bij een bepaalde bestemming.

## De opdracht
1. Open een opdrachtprompt en voer route print uit.
2. Zoek de regel met netwerkdoel 0.0.0.0 en noteer de gateway.
3. Zoek de regel voor het eigen subnet en noteer de bijbehorende interface.
4. Leg uit welke route de pc kiest als er twee routes naar hetzelfde doel bestaan, aan de hand van de metric.

```cmd safe
route print
```

## Beoordelingscriteria
- Je noemt de standaardgateway uit de regel met 0.0.0.0.
- Je vindt de regel voor het eigen subnet en koppelt die aan de juiste interface.
- Je legt uit dat bij gelijke routes de laagste metric wint.

## Verwachte uitkomst
Je kunt in de routetabel van de pc aanwijzen waar internetverkeer naartoe gaat en welke interface het gebruikt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-inter-vlan
title: "Oefenopdracht: Routering tussen twee VLAN's met een router"
category: oefenopdrachten
subcategory: Routing
description: Laat verkeer tussen twee VLAN's lopen via subinterfaces op één routerpoort met 802.1Q-tagging en test de verbinding.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS]
tags: [oefenopdracht, oefening, inter-VLAN-routing, router-on-a-stick, subinterface, 802.1Q, gateway, VLAN]
labs: [Cisco Packet Tracer (.pkt-bestand), Netwerk met 1 router 1 switch en 2 VLAN's, Twee pc's één per VLAN]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je zet routering op tussen VLAN 10 en VLAN 20 met één fysieke verbinding naar de router. Dit heet router-on-a-stick.

## De opdracht
1. Zet de verbinding tussen router en switch in trunk-modus en zet de fysieke poort aan met no shutdown.
2. Maak op de router subinterface Gi0/0.10 aan met encapsulation dot1q 10 en ip-adres 10.0.10.1 255.255.255.0.
3. Maak subinterface Gi0/0.20 aan met encapsulation dot1q 20 en ip-adres 10.0.20.1 255.255.255.0.
4. Gebruik deze adressen als default gateway op pc's in beide VLAN's en test met ping tussen de twee VLAN's.

## Beoordelingscriteria
- Elke subinterface heeft de juiste VLAN-tag en een gateway-adres.
- Pc's in VLAN 10 en VLAN 20 bereiken elkaar via de router.
- Je legt uit waarom de gateway op elke pc in het eigen VLAN moet liggen.

## Verwachte uitkomst
Verkeer tussen VLAN 10 en VLAN 20 loopt via de router en de ping slaagt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-ping-test
title: "Oefenopdracht: Verbinding testen met ping"
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: Test stap voor stap de verbinding van een pc met de gateway, een extern IP-adres en een domeinnaam, zodat je het laag in het netwerkpad kunt aanwijzen.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [ping, ipconfig]
tags: [oefenopdracht, oefening, ping, ICMP, gateway, connectiviteit, diagnose, netwerkpad]
labs: [Windows 11 client VM, Pc met een gateway en internetverbinding]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je gebruikt ping om te bepalen waar in het netwerkpad de verbinding stopt. Je werkt van dichtbij naar ver weg.

## De opdracht
1. Zoek het adres van de gateway op met ipconfig.
2. Ping de gateway met ping -n 4 gatewayadres.
3. Ping daarna 8.8.8.8 om te testen of internet via een IP-adres bereikbaar is.
4. Ping ten slotte een domeinnaam. Faalt die, maar slaagt stap 3, dan ligt het probleem waarschijnlijk bij DNS.

```cmd safe
ping -n 4 8.8.8.8
```

## Beoordelingscriteria
- Je noteert per stap of de ping slaagde of faalde.
- Je kunt uitleggen wat het verschil is tussen een gefaalde ping naar de gateway en een gefaalde ping naar 8.8.8.8.
- Je koppelt een gefaalde domeinnaam aan DNS als de IP-ping wel slaagt.

## Verwachte uitkomst
Je wijst met vier pingtests de laag aan waarop de verbinding faalt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-tracert
title: "Oefenopdracht: Pad naar een server volgen met tracert"
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: Volg met tracert het pad van je pc naar een extern adres en herken het knooppunt waar de vertraging of de time-outs optreden.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [tracert]
tags: [oefenopdracht, oefening, tracert, hops, time-out, latentie, netwerkpad, routers]
labs: [Windows 11 client VM, Pc met internetverbinding]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je maakt het netwerkpad van je pc naar een bestemming zichtbaar. Je leert vertragingen per hop lokaliseren.

## De opdracht
1. Voer tracert 8.8.8.8 uit in een opdrachtprompt.
2. Noteer het aantal hops en het adres van de eerste hop, meestal je gateway.
3. Let op regels met een sterretje. Een sterretje op één tussenstation is niet altijd een storing. Als alle volgende hops ook geen antwoord geven, is er wel een probleem.
4. Vergelijk de tijd per hop en noteer de hop waar de tijd duidelijk omhooggaat.

```cmd safe
tracert 8.8.8.8
```

## Beoordelingscriteria
- Je noemt het aantal hops en identificeert de eerste hop als gateway.
- Je legt uit waarom één sterretje niet altijd een storing betekent.
- Je wijst minstens één hop aan waar de latentie duidelijk oploopt.

## Verwachte uitkomst
Je hebt een overzicht van het pad met de tijd per hop, en je kunt een verdacht knooppunt benoemen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-dns-nslookup
title: "Oefenopdracht: DNS-problemen opsporen met nslookup"
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: Controleer met nslookup of een domeinnaam correct wordt omgezet naar een IP-adres en vergelijk het antwoord van de eigen DNS-server met dat van een publieke server.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [nslookup, ipconfig]
tags: [oefenopdracht, oefening, DNS, nslookup, resolver, domeinnaam, DNS-server, naamresolutie]
labs: [Windows 11 client VM, Pc met een ingestelde DNS-server]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je onderscheidt een DNS-probleem van een netwerkprobleem. Dat doe je met nslookup en een vergelijking van twee DNS-servers.

## De opdracht
1. Zoek met ipconfig /all de ingestelde DNS-server van je pc op.
2. Voer nslookup www.example.com uit en noteer het IP-adres dat terugkomt.
3. Voer nslookup www.example.com 8.8.8.8 uit om een andere DNS-server te gebruiken.
4. Vergelijk de twee antwoorden en bepaal of de eigen DNS-server een fout geeft.

```cmd safe
nslookup www.example.com
```

## Beoordelingscriteria
- Je noemt de DNS-server die je pc gebruikt.
- Je vergelijkt de antwoorden van de eigen server en van 8.8.8.8.
- Je trekt een conclusie uit het verschil tussen beide antwoorden.

## Verwachte uitkomst
Je kunt aangeven of de naamomzetting op de eigen DNS-server faalt, of dat het netwerk zelf het probleem is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-poorten-netstat
title: "Oefenopdracht: Open verbindingen controleren met netstat"
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: Bekijk met netstat welke luisterpoorten en verbindingen op een pc actief zijn en koppel de poorten aan het programma dat ze gebruikt.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [netstat, Taakbeheer]
tags: [oefenopdracht, oefening, netstat, luisterpoorten, TCP, UDP, verbindingen, proces]
labs: [Windows 11 client VM, Actieve programma's die netwerkpoorten openen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je ziet welke programma's netwerkverbindingen openen en op welke poorten ze luisteren. Zo herken je onverwachte open poorten.

## De opdracht
1. Voer netstat -ano uit in een opdrachtprompt.
2. Zoek regels met de status LISTENING en noteer het poortnummer en het PID.
3. Zoek het PID op in Taakbeheer, tabblad Details, om het bijbehorende programma te achterhalen.
4. Beoordeel of elke luisterpoort verwacht is voor deze pc.

```cmd safe
netstat -ano
```

## Beoordelingscriteria
- Je vindt minstens drie luisterpoorten met hun PID.
- Je koppelt minstens één PID aan een programma in Taakbeheer.
- Je noemt een onverwachte poort en beschrijft hoe je die verder zou onderzoeken.

## Verwachte uitkomst
Je hebt een lijst van luisterpoorten met bijbehorende programma's, en een oordeel over welke poorten verwacht zijn.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-wifi-status
title: "Oefenopdracht: Wifi-verbinding en signaalsterkte controleren"
category: oefenopdrachten
subcategory: Draadloos netwerk
description: Controleer met netsh of de pc verbonden is met het juiste draadloze netwerk en hoe sterk het signaal is.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [netsh, Windows-instellingen]
tags: [oefenopdracht, oefening, wifi, signaalsterkte, SSID, verbindingsstatus, draadloos, netsh]
labs: [Windows 11 laptop met wifi-adapter, Toegang tot een draadloos netwerk (SSID)]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de status van een wifi-verbinding lezen en het signaal beoordelen. Je weet daarna of een slechte verbinding aan het signaal of aan iets anders ligt.

## De opdracht
1. Voer netsh wlan show interfaces uit.
2. Noteer de SSID, de status, het radiotype en de signaalsterkte in procenten.
3. Vergelijk de signaalsterkte met de afstand tot het toegangspunt. Noteer het verschil als je de pc verplaatst.
4. Noteer het kanaal en de band (2.4 GHz of 5 GHz). Verklaar waarom 5 GHz vaak sneller is, maar een kortere reikwijdte heeft.

```cmd safe
netsh wlan show interfaces
```

## Beoordelingscriteria
- Je noemt de SSID en de verbindingsstatus correct.
- Je geeft de signaalsterkte en beoordeelt of die voldoende is.
- Je legt uit wat het verschil is tussen 2.4 GHz en 5 GHz.

## Verwachte uitkomst
Je ziet in één opdracht of de pc verbonden is, met welk netwerk, en hoe sterk het signaal is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-wifi-profiel
title: "Oefenopdracht: Opgeslagen wifi-profielen bekijken op Windows"
category: oefenopdrachten
subcategory: Draadloos netwerk
description: Bekijk welke wifi-netwerken een Windows-pc heeft opgeslagen en controleer het beveiligingstype van een profiel, zonder het wachtwoord te tonen.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [netsh]
tags: [oefenopdracht, oefening, wifi-profiel, opgeslagen netwerken, SSID, authenticatie, versleuteling, draadloos]
labs: [Windows 11 laptop met wifi-adapter, Opgeslagen wifi-profielen op de pc]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je bekijkt welke draadloze netwerken op de pc bekend zijn. Ook zie je welk type beveiliging elk netwerk gebruikt.

## De opdracht
1. Voer netsh wlan show profiles uit en noteer alle opgeslagen SSID's.
2. Kies één profiel en bekijk de instellingen met netsh wlan show profile name="SSID".
3. Noteer het type authenticatie en de versleuteling, zoals WPA2-Persoonlijk of WPA3-Persoonlijk.
4. Verwijder in deze oefening niets. Beschrijf alleen wat je zou doen met een verouderd profiel.

```cmd safe
netsh wlan show profiles
```

## Beoordelingscriteria
- Je noemt alle opgeslagen SSID's van de pc.
- Je noemt het authenticatie- en versleutelingstype van één profiel.
- Je beschrijft waarom een wachtwoord niet in een verslag of ticket hoort te staan.

## Verwachte uitkomst
Je hebt een overzicht van de opgeslagen wifi-netwerken en weet welke beveiliging elk netwerk gebruikt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-ssid-kanaal
title: "Oefenopdracht: Kanaalkeuze van een draadloos netwerk beoordelen"
category: oefenopdrachten
subcategory: Draadloos netwerk
description: Beoordeel met netsh welke kanalen in de omgeving bezet zijn en bepaal welk kanaal voor een access point het minst storing geeft.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [netsh]
tags: [oefenopdracht, oefening, kanaal, 2.4 GHz, interferentie, SSID, BSSID, kanaalplanning]
labs: [Windows 11 laptop met wifi-adapter, Zichtbare draadloze netwerken in de omgeving]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert bezette kanalen herkennen en een verstandige kanaalkeuze onderbouwen. Je past daarbij kennis over overlap in de 2.4 GHz-band toe.

## De opdracht
1. Voer netsh wlan show networks mode=bssid uit.
2. Noteer per netwerk het kanaal en de signaalsterkte.
3. Tel hoeveel netwerken op 2.4 GHz op kanaal 1, 6 en 11 zitten.
4. Kies het minst bezette kanaal en leg uit waarom de kanalen 1, 6 en 11 elkaar niet overlappen.

```cmd safe
netsh wlan show networks mode=bssid
```

## Beoordelingscriteria
- Je hebt de kanalen van alle zichtbare netwerken genoteerd.
- Je kiest het minst bezette kanaal op basis van je tellingen.
- Je legt uit dat de kanalen 1, 6 en 11 in de 2.4 GHz-band niet overlappen.

## Verwachte uitkomst
Je hebt een onderbouwde kanaalkeuze voor een access point, met een korte uitleg over kanaaloverlap.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-wifi-beveiliging
title: "Oefenopdracht: Beveiliging van een wifi-netwerk beoordelen"
category: oefenopdrachten
subcategory: Draadloos netwerk
description: Beoordeel de beveiligingsinstellingen van een wifi-netwerk op versleuteling, WPS, wachtwoordsterkte en een apart gastennetwerk.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Routerbeheer]
tags: [oefenopdracht, oefening, WPA2, WPA3, beveiliging, gastennetwerk, WPS, access point]
labs: [Eigen wifi-router met beheerpagina, Beheerdersaccount van de router]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je controleert of een draadloos netwerk veilig is ingericht. Je kijkt naar versleuteling, wachtwoord en de scheiding van gastenverkeer.

## De opdracht
1. Log in op de beheerpagina van je eigen router en open het wifi-gedeelte.
2. Controleer welk beveiligingstype is ingesteld. WPA3 of WPA2-Persoonlijk is de norm. WEP en WPA zijn verouderd.
3. Beoordeel de lengte en complexiteit van het wachtwoord, en kijk of WPS is ingeschakeld.
4. Kijk of er een apart gastennetwerk bestaat en noteer welke verbindingen daarvan gescheiden zijn.

## Beoordelingscriteria
- Je noemt het ingestelde beveiligingstype en beoordeelt dat.
- Je beschrijft of WPS aan of uit staat, en waarom dat relevant is.
- Je benoemt het voordeel van een apart gastennetwerk.

## Verwachte uitkomst
Je hebt een korte beoordeling van de wifi-beveiliging met maximaal drie verbeterpunten die je zelf kunt doorvoeren.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
