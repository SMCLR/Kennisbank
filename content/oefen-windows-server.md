---
id: oefen-wsrv-ad-gebruikers-groepen
title: Oefenopdracht: gebruikers en groepen in Active Directory inrichten volgens een OU-structuur
category: oefenopdrachten
subcategory: Active Directory
description: Oefenopdracht waarin je een OU-structuur, gebruikers en beveiligingsgroepen aanmaakt en de lidmaatschappen controleert.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Active Directory, PowerShell]
tags: [oefenopdracht, oefening, active directory, ou, beveiligingsgroep, gebruikers, lidmaatschap]
labs: [Windows Server 2022 VM, Domeincontroller met Active Directory, Ontwerp van de OU-structuur, Lijst met gebruikers en afdelingen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je bouwt een OU-structuur en vult die met gebruikers en groepen zoals de opdracht beschrijft.

## De opdracht

1. Maak de OU's aan die in het ontwerp staan.
2. Maak per afdeling een beveiligingsgroep aan.
3. Maak de gebruikers aan in de juiste OU en voeg ze toe aan hun groep.
4. Controleer de lidmaatschappen en leg de controle vast.

## Beoordelingscriteria

- De OU-structuur komt overeen met het ontwerp.
- Elke gebruiker zit in de juiste groep.
- De controle staat in het verslag.

## Verwachte uitkomst

Een werkende OU-structuur met gebruikers en een controleverslag.

```powershell safe
Get-ADGroupMember -Identity 'G_Verkoop' | Select-Object Name, SamAccountName
```

> [!VERIFIEER] Oefensjabloon zonder bron. De groepsnaam is een voorbeeld; gebruik de naamgeving uit de opdracht.
---
id: oefen-wsrv-ad-wachtwoord-verloop
title: Oefenopdracht: verlopende wachtwoorden in Active Directory opsporen en rapporteren
category: oefenopdrachten
subcategory: Active Directory
description: Oefenopdracht waarin je accounts zoekt met een wachtwoord dat binnenkort verloopt en een rapport maakt.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, Active Directory, PowerShell]
tags: [oefenopdracht, oefening, wachtwoord, verloop, active directory, rapport, csv]
labs: [Domeincontroller VM, Active Directory met testgebruikers, Map voor het CSV-bestand, Wachtwoordbeleid van het domein]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je vindt accounts waarvan het wachtwoord binnenkort verloopt en zet ze in een rapport.

## De opdracht

1. Zoek de gebruikers in een gegeven OU op met een wachtwoord dat binnenkort verloopt.
2. Bereken per account de resterende dagen.
3. Sorteer de lijst en sla hem op als CSV-bestand.
4. Beschrijf welke accounts je als eerste benadert en waarom.

## Beoordelingscriteria

- De berekening van de resterende dagen klopt.
- Het CSV-bestand bevat de gevraagde kolommen.
- Het verslag bevat een prioriteit per account.

## Verwachte uitkomst

Een CSV-rapport met de verlopende accounts en een korte toelichting.

> [!VERIFIEER] Oefensjabloon zonder bron. De berekening van het verloop verschilt per wachtwoordbeleid; controleer dit in je omgeving.
---
id: oefen-wsrv-ad-beheer-delegatie
title: Oefenopdracht: beheerrechten delegeren op een OU zonder domeinadminrechten te geven
category: oefenopdrachten
subcategory: Active Directory
description: Oefenopdracht waarin je een helpdeskgroep beperkte rechten op een OU geeft en de grenzen van die rechten controleert.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, Active Directory, Delegatie]
tags: [oefenopdracht, oefening, delegatie, helpdesk, ou, rechten, minste rechten]
labs: [Domeincontroller VM, OU met testgebruikers, Helpdeskaccount zonder domeinadminrechten, Windows 10/11 client VM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je geeft een helpdeskgroep alleen de rechten die nodig zijn om wachtwoorden te resetten in één OU.

## De opdracht

1. Beschrijf welke taken de helpdesk moet kunnen uitvoeren.
2. Delegeer alleen de rechten voor die taken op de gewenste OU.
3. Test met een helpdeskaccount dat een wachtwoord kan worden gereset binnen de OU.
4. Test dat dezelfde account buiten de OU geen wijzigingen kan doen.

## Beoordelingscriteria

- De rechten zijn beperkt tot de gevraagde taken.
- Beide tests zijn vastgelegd.
- Het verslag legt de keuze van de rechten uit.

## Verwachte uitkomst

Een delegatie op de OU en een verslag van de twee tests.

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de delegatiewizard van Active Directory en controleer de rechten die je kiest.
---
id: oefen-wsrv-ad-replicatie-controle
title: Oefenopdracht: replicatie tussen twee domeincontrollers controleren en een afwijking verklaren
category: oefenopdrachten
subcategory: Active Directory
description: Oefenopdracht waarin je de replicatiestatus tussen domeincontrollers controleert en de uitvoer verklaart.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, Active Directory, repadmin, dcdiag]
tags: [oefenopdracht, oefening, replicatie, domeincontroller, repadmin, dcdiag, storing]
labs: [Twee domeincontroller VM, Replicatie tussen de domeincontrollers, Beheerdersaccount op beide servers]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je controleert of de domeincontrollers elkaars wijzigingen ontvangen en verklaart eventuele afwijkingen.

## De opdracht

1. Voer een replicatieoverzicht uit op de domeincontrollers.
2. Voer een gezondheidscontrole van de domeincontroller uit.
3. Beschrijf de meldingen en de betekenis daarvan.
4. Bepaal of de afwijking een actie vereist.

## Beoordelingscriteria

- De uitvoer van beide controles is vastgelegd.
- De afwijkingen zijn juist verklaard.
- Het verslag bevat een advies per afwijking.

## Verwachte uitkomst

Een verslag met de uitvoer van de controles en een verklaring.

```cmd safe
repadmin /replsummary
```

```cmd safe
dcdiag /v
```

> [!VERIFIEER] Oefensjabloon zonder bron. De uitvoer van beide commando's verschilt per omgeving; lees de meldingen in jouw opstelling.
---
id: oefen-wsrv-dns-zone-controle
title: Oefenopdracht: een DNS-zone controleren en een ontbrekend record toevoegen
category: oefenopdrachten
subcategory: DNS en DHCP
description: Oefenopdracht waarin je de DNS-zone van een server controleert en een ontbrekend record aanmaakt en test.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, DNS, PowerShell]
tags: [oefenopdracht, oefening, dns, zone, record, a-record, controle]
labs: [Windows Server 2022 VM, DNS-serverrol, Zone met ontbrekend record]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je controleert een DNS-zone en voegt een ontbrekend record toe zodat de naam wordt opgelost.

## De opdracht

1. Lees de zones en de records uit.
2. Vind het ontbrekende record uit de opdracht.
3. Voeg het record toe en test de naamresolutie.
4. Leg vast welke wijziging je hebt gedaan.

## Beoordelingscriteria

- Het record staat op de juiste zone en heeft het juiste adres.
- De naamresolutie is getest.
- Het verslag bevat de wijziging.

## Verwachte uitkomst

Een werkend record en een verslag van de wijziging.

```powershell safe
Get-DnsServerZone
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de zone en het adres uit de opdracht.
---
id: oefen-wsrv-dhcp-scope-reservering
title: Oefenopdracht: een DHCP-scope inrichten met een reservering voor een vaste server
category: oefenopdrachten
subcategory: DNS en DHCP
description: Oefenopdracht waarin je een DHCP-scope met uitsluitingen en een reservering aanmaakt en de uitgegeven adressen controleert.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, DHCP, PowerShell]
tags: [oefenopdracht, oefening, dhcp, scope, reservering, uitsluiting, lease]
labs: [Windows Server 2022 VM, DHCP-serverrol, Adresplan met scope en reservering, MAC-adres van de server]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je richt een DHCP-scope in die de juiste adressen uitgeeft en een vaste server een vast adres geeft.

## De opdracht

1. Maak de scope aan met het bereik uit het adresplan.
2. Sluit de adressen uit die voor vaste apparaten zijn gereserveerd.
3. Maak een reservering aan voor de server met het gegeven MAC-adres.
4. Controleer de uitgegeven leases.

## Beoordelingscriteria

- Het bereik en de uitsluitingen komen overeen met het plan.
- De reservering geeft het juiste adres aan de server.
- De controle van de leases is vastgelegd.

## Verwachte uitkomst

Een werkende scope met reservering en een verslag van de controle.

```powershell safe
Get-DhcpServerv4Lease
```

> [!VERIFIEER] Oefensjabloon zonder bron. Pas het bereik aan op het adresplan van de opdracht.
---
id: oefen-wsrv-dhcp-relay-controle
title: Oefenopdracht: DHCP-verzoeken via een relay naar een server in een ander subnet laten werken
category: oefenopdrachten
subcategory: DNS en DHCP
description: Oefenopdracht waarin je controleert of een DHCP-relay op de router verzoeken doorstuurt naar de DHCP-server.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, DHCP, Relay, Netwerk]
tags: [oefenopdracht, oefening, dhcp relay, ip helper, subnet, dhcp-server, controle]
labs: [Windows Server 2022 DHCP-server, Netwerk met twee subnetten, Router met DHCP-relay, Windows 10/11 client VM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je laat een client in een ander subnet een adres krijgen via een DHCP-relay.

## De opdracht

1. Controleer de DHCP-server en de scope voor het andere subnet.
2. Controleer de relayinstelling op de router.
3. Start een client in het andere subnet en vraag een adres aan.
4. Beschrijf wat je ziet als de relay niet werkt.

## Beoordelingscriteria

- De relayinstelling is juist en gecontroleerd.
- De client krijgt een adres uit de juiste scope.
- Het verslag beschrijft de storingsstappen.

## Verwachte uitkomst

Een client met een adres uit de juiste scope en een verslag van de controle.

> [!VERIFIEER] Oefensjabloon zonder bron. De naam van de relayinstelling verschilt per routermerk; controleer de documentatie van je apparaat.
---
id: oefen-wsrv-dns-forwarder-internet
title: Oefenopdracht: een DNS-forwarder instellen en de naamresolutie naar externe namen testen
category: oefenopdrachten
subcategory: DNS en DHCP
description: Oefenopdracht waarin je een DNS-server externe namen laat doorsturen naar een upstreamserver en de resolutie test.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, DNS, Forwarder, nslookup]
tags: [oefenopdracht, oefening, dns, forwarder, upstream, resolutie, nslookup]
labs: [Windows Server 2022 VM met DNS-rol, Upstream DNS-server, Interne testnaam, Externe testnaam]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je zorgt dat de DNS-server namen buiten het eigen domein kan oplossen via een upstreamserver.

## De opdracht

1. Stel de upstreamserver in als forwarder met het adres uit de opdracht.
2. Test de resolutie van een interne naam en van een externe naam.
3. Beschrijf het verschil tussen de twee tests.
4. Leg uit wat er gebeurt als de forwarder niet bereikbaar is.

## Beoordelingscriteria

- De forwarder is ingesteld en beide tests zijn vastgelegd.
- Het verschil tussen interne en externe resolutie is juist beschreven.
- Het verslag beschrijft het gedrag bij een storing van de forwarder.

## Verwachte uitkomst

Een werkende forwarder en een verslag van de tests.

```cmd safe
nslookup www.voorbeeld.nl 192.0.2.53
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de adressen uit de opdracht; 192.0.2.53 is een voorbeeldadres.
---
id: oefen-wsrv-dhcp-leases-analyse
title: Oefenopdracht: DHCP-leases controleren en de scope op vrije adressen beoordelen
category: oefenopdrachten
subcategory: DNS en DHCP
description: Oefenopdracht waarin je het aantal uitgegeven en vrije adressen in een scope controleert en een advies geeft over het bereik.
kind: template
platform: Windows Server 2019/2022
difficulty: beginner
tech: [Windows Server, DHCP, PowerShell]
tags: [oefenopdracht, oefening, dhcp, lease, scope, capaciteit, vrije adressen]
labs: [Windows Server 2022 VM met DHCP-rol, DHCP-scope met leases, Groeiplan van het netwerk]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je beoordeelt of het adresbereik van een scope voldoende is voor het aantal apparaten.

## De opdracht

1. Lees het aantal uitgegeven leases en het aantal vrije adressen uit.
2. Bereken het percentage gebruikt bereik.
3. Beoordeel of het bereik voldoende is voor de groei in de opdracht.
4. Doe een advies met een concrete maatregel.

## Beoordelingscriteria

- De berekening van het percentage klopt.
- Het advies is onderbouwd met de cijfers.
- Het verslag noemt de groei die is meegenomen.

## Verwachte uitkomst

Een korte analyse van de scope met een advies.

```powershell safe
Get-DhcpServerv4ScopeStatistics
```

> [!VERIFIEER] Oefensjabloon zonder bron. De controle van het aantal leases is afhankelijk van de versie van Windows Server.
---
id: oefen-wsrv-smb-share-rechten
title: Oefenopdracht: een gedeelde map op een bestandsserver met share- en NTFS-rechten beveiligen
category: oefenopdrachten
subcategory: Bestandsservers en rechten
description: Oefenopdracht waarin je een share aanmaakt waarvan de share-rechten en NTFS-rechten samen het gewenste beeld geven.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, SMB, NTFS, PowerShell]
tags: [oefenopdracht, oefening, share, smb, ntfs, rechten, bestandsserver]
labs: [Windows Server 2022 VM, Bestandsserver met NTFS-rechten, Testgebruikers in verschillende groepen, Windows 10/11 client VM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je maakt een share aan en laat zien dat de share-rechten en de NTFS-rechten elkaar aanvullen.

## De opdracht

1. Maak de map en de share aan volgens de opdracht.
2. Stel de share-rechten in op de gevraagde groepen.
3. Stel de NTFS-rechten in met het principe van minste rechten.
4. Controleer de effectieve rechten van één gebruiker.

## Beoordelingscriteria

- De share-rechten en NTFS-rechten zijn beide ingesteld en gecontroleerd.
- De effectieve rechten komen overeen met de opdracht.
- Het verslag legt uit waarom je beide lagen gebruikt.

## Verwachte uitkomst

Een beveiligde share en een verslag van de controle van de effectieve rechten.

```powershell safe
Get-SmbShareAccess -Name 'Afdelingen'
```

> [!VERIFIEER] Oefensjabloon zonder bron. De naam van de share is een voorbeeld.
---
id: oefen-wsrv-quota-schijfgebruik
title: Oefenopdracht: schijfquota instellen op een bestandsserver en een gebruiksrapport maken
category: oefenopdrachten
subcategory: Bestandsservers en rechten
description: Oefenopdracht waarin je een quotum instelt op een map en een rapport maakt van het gebruik.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, FSRM, Schijfquota]
tags: [oefenopdracht, oefening, quota, fsrm, schijfgebruik, rapport, bestandsserver]
labs: [Windows Server 2022 VM, FSRM-rol, Gedeelde map met testbestanden, Limiet uit de opdracht]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je beperkt het schijfgebruik van een map en laat zien hoe je het gebruik meet.

## De opdracht

1. Stel een quotum in op de gewenste map met de gegeven limiet.
2. Test het quotum door een bestand te kopiëren dat de limiet overschrijdt.
3. Maak een rapport van het gebruik per gebruiker of map.
4. Beschrijf wat er gebeurt als een gebruiker de limiet bereikt.

## Beoordelingscriteria

- Het quotum is ingesteld en de test is vastgelegd.
- Het rapport bevat het gebruik per map.
- Het verslag beschrijft het gedrag bij het bereiken van de limiet.

## Verwachte uitkomst

Een quotum en een rapport van het gebruik.

> [!VERIFIEER] Oefensjabloon zonder bron. De functie is niet op alle edities van Windows Server beschikbaar; controleer de installatie.
---
id: oefen-wsrv-profiel-opruimen
title: Oefenopdracht: oude gebruikersprofielen op een terminalserver veilig opruimen
category: oefenopdrachten
subcategory: Bestandsservers en rechten
description: Oefenopdracht waarin je profielen zoekt die lang niet zijn gebruikt, een lijst maakt en ze alleen na controle verwijdert.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, PowerShell, Profielen]
tags: [oefenopdracht, oefening, profiel, opruimen, terminalserver, dry-run, verwijderen]
labs: [Windows Server 2022 VM als terminalserver, Testmap met oude profielen, Lijst van actieve profielen, Back-up van de profielen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je ruimt oude profielen op zonder per ongeluk actieve profielen te verwijderen.

## De opdracht

1. Zoek de profielen die langer dan de grens in de opdracht niet zijn gebruikt.
2. Maak een lijst en controleer die handmatig.
3. Sluit actieve profielen en beheerdersprofielen uit.
4. Verwijder alleen na goedkeuring en noteer wat je hebt verwijderd.

## Beoordelingscriteria

- De lijst is gemaakt en handmatig gecontroleerd.
- Actieve en beheerdersprofielen zijn uitgesloten.
- Het verslag bevat de verwijderde profielen.

## Verwachte uitkomst

Een lijst van oude profielen en een verslag van de opruiming.

> [!VERIFIEER] Oefensjabloon zonder bron. Verwijderen van profielen is onomkeerbaar; werk eerst met een lijst en een testmap.
---
id: oefen-wsrv-share-auditing
title: Oefenopdracht: toegang tot een gedeelde map registreren met auditing en de logs lezen
category: oefenopdrachten
subcategory: Bestandsservers en rechten
description: Oefenopdracht waarin je auditing op een map instelt, testtoegang uitvoert en de gebeurtenissen in het logboek terugvindt.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, Auditing, Gebeurtenislogboek]
tags: [oefenopdracht, oefening, auditing, logging, bestandsserver, gebeurtenis, toegang]
labs: [Windows Server 2022 VM, Auditingbeleid, Gedeelde map met testbestand, Testgebruikeraccount]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je registreert wie welk bestand opent en leert die gebeurtenissen terugvinden.

## De opdracht

1. Schakel auditing in voor de gewenste map.
2. Open en wijzig een testbestand met een testgebruiker.
3. Zoek de gebeurtenissen in het beveiligingslogboek.
4. Beschrijf welke gegevens de gebeurtenis bevat en welke ontbreken.

## Beoordelingscriteria

- Auditing is op de juiste map ingesteld.
- De testgebeurtenissen zijn teruggevonden.
- Het verslag beschrijft de inhoud van de gebeurtenissen.

## Verwachte uitkomst

Een verslag met de auditgebeurtenissen van de testtoegang.

```powershell safe
Get-WinEvent -LogName Security -MaxEvents 20
```

> [!VERIFIEER] Oefensjabloon zonder bron. Auditing kan veel logregels geven; beperk het tot de gevraagde map.
---
id: oefen-wsrv-gpo-koppelen-scope
title: Oefenopdracht: een groepsbeleidsobject koppelen aan een OU en de werking controleren
category: oefenopdrachten
subcategory: Groepsbeleid (GPO)
description: Oefenopdracht waarin je een GPO aan de juiste OU koppelt en controleert welke instellingen op een client worden toegepast.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Groepsbeleid, gpresult]
tags: [oefenopdracht, oefening, gpo, groepsbeleid, koppelen, ou, gpresult, toepassing]
labs: [Domeincontroller VM, Windows 10/11 client VM, OU met testgebruiker, Groepsbeleidsbeheer (GPMC)]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je koppelt een GPO aan de juiste OU en toont aan dat de instelling op de client wordt toegepast.

## De opdracht

1. Maak een GPO met de gevraagde instelling aan.
2. Koppel de GPO aan de OU van de testgebruiker.
3. Pas het beleid toe op een client en controleer dat de instelling is toegepast.
4. Beschrijf waarom de instelling niet werkt als de koppeling op de verkeerde OU staat.

## Beoordelingscriteria

- De GPO staat gekoppeld aan de juiste OU.
- De toepassing is met een controle vastgelegd.
- Het verslag beschrijft de gevolgen van een verkeerde koppeling.

## Verwachte uitkomst

Een gekoppelde GPO en een verslag van de controle op de client.

```cmd safe
gpresult /r
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de instelling uit de opdracht en controleer de naam in Beheer van groepsbeleid.
---
id: oefen-wsrv-gpo-herstel-terugdraaien
title: Oefenopdracht: een wijziging in een GPO terugdraaien na een verkeerde instelling
category: oefenopdrachten
subcategory: Groepsbeleid (GPO)
description: Oefenopdracht waarin je een GPO-wijziging herstelt vanuit een back-up en het resultaat controleert.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, Groepsbeleid, Back-up]
tags: [oefenopdracht, oefening, gpo, herstel, terugdraaien, back-up, versiebeheer]
labs: [Domeincontroller VM, Groepsbeleidsbeheer (GPMC), Back-upmap voor GPO-back-ups, Windows 10/11 client VM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je herstelt een GPO naar een eerdere staat en beschrijft hoe je zo'n herstel voorbereidt.

## De opdracht

1. Maak een back-up van de GPO voordat je hem wijzigt.
2. Wijzig de instelling op een manier die de opdracht beschrijft.
3. Herstel de GPO vanuit de back-up.
4. Controleer dat de oude instelling weer geldt.

## Beoordelingscriteria

- De back-up is gemaakt voor de wijziging.
- Het herstel is gecontroleerd op de client.
- Het verslag beschrijft wat je zou doen zonder back-up.

## Verwachte uitkomst

Een hersteld GPO en een verslag van de stappen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de functies voor back-up en herstel van GPO's in je omgeving.
---
id: oefen-wsrv-gpo-wachtwoordbeleid-domein
title: Oefenopdracht: een wachtwoordbeleid voor het domein instellen en de toepassing controleren
category: oefenopdrachten
subcategory: Groepsbeleid (GPO)
description: Oefenopdracht waarin je een domein-wachtwoordbeleid instelt, het beleid vergelijkt met de norm en de toepassing controleert.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Active Directory, Wachtwoordbeleid]
tags: [oefenopdracht, oefening, wachtwoordbeleid, domein, norm, toepassing, controle]
labs: [Domeincontroller VM, Norm voor het wachtwoordbeleid, Windows 10/11 client VM, Testdomein]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je stelt het wachtwoordbeleid van het domein in volgens de norm en controleert dat het wordt toegepast.

## De opdracht

1. Lees het huidige domeinbeleid uit.
2. Stel de minimale lengte en de geschiedenis in volgens de norm.
3. Controleer het beleid op een client na het bijwerken van het beleid.
4. Beschrijf waarom een fijnmazig beleid kan afwijken.

## Beoordelingscriteria

- De instellingen komen overeen met de norm.
- De controle op een client is vastgelegd.
- Het verslag noemt het verschil tussen domein- en lokaal beleid.

## Verwachte uitkomst

Een domeinbeleid volgens de norm en een verslag van de controle.

```powershell safe
Get-ADDefaultDomainPasswordPolicy
```

> [!VERIFIEER] Oefensjabloon zonder bron. Wijzigingen in het domeinbeleid hebben effect op alle gebruikers; test dit eerst in een testdomein.
---
id: oefen-wsrv-backup-status-versies
title: Oefenopdracht: de back-upstatus van een server controleren en de versies van een bestand terugvinden
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefenopdracht waarin je controleert of de back-up draait en een eerdere versie van een bestand herstelt.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Windows Server Backup, wbadmin]
tags: [oefenopdracht, oefening, back-up, herstel, wbadmin, versie, bestand]
labs: [Windows Server 2022 VM, Windows Server Backup, Back-upopslag, Testbestand met meerdere versies]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je controleert de back-upstatus en herstelt een eerdere versie van een bestand.

## De opdracht

1. Controleer de laatste back-up en de bewaarde versies.
2. Kies een versie van het testbestand.
3. Herstel het bestand naar een andere locatie en controleer de inhoud.
4. Beschrijf hoe je een volledige server zou herstellen.

## Beoordelingscriteria

- De status van de back-up is gecontroleerd en vastgelegd.
- Het bestand is hersteld en de inhoud klopt.
- Het verslag beschrijft het herstel van een volledige server.

## Verwachte uitkomst

Een hersteld bestand en een verslag van de controle.

```cmd safe
wbadmin get versions
```

> [!VERIFIEER] Oefensjabloon zonder bron. Herstel naar een andere locatie om het origineel niet te overschrijven.
---
id: oefen-wsrv-backup-testherstel
title: Oefenopdracht: een testherstel van een back-up uitvoeren en de hersteltijd meten
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefenopdracht waarin je een back-up test-herstelt op een aparte machine en de duur en het resultaat vastlegt.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, Back-up, Herstel]
tags: [oefenopdracht, oefening, testherstel, hersteltijd, rto, back-up, controle]
labs: [Back-up van de server, Aparte herstelomgeving VM, Windows Server Backup, Tijdmeting van het herstel]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je bewijst dat een back-up bruikbaar is door hem te herstellen en de hersteltijd te meten.

## De opdracht

1. Kies een back-up en een herstelomgeving die niet de productieserver is.
2. Herstel de gegevens en meet de tijd.
3. Controleer of de gegevens compleet en leesbaar zijn.
4. Vergelijk de hersteltijd met de eis uit de opdracht.

## Beoordelingscriteria

- Het herstel is op een aparte omgeving uitgevoerd.
- De hersteltijd is gemeten en vergeleken met de eis.
- De controle van de gegevens is vastgelegd.

## Verwachte uitkomst

Een verslag met de hersteltijd en het resultaat van de controle.

> [!VERIFIEER] Oefensjabloon zonder bron. Herstel nooit over de productiegegevens heen tijdens een oefenopdracht.
---
id: oefen-wsrv-backup-bewaartermijn
title: Oefenopdracht: een bewaarbeleid voor back-ups opstellen en de naleving controleren
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefenopdracht waarin je een bewaarbeleid met een schema en bewaartermijn opstelt en controleert of het wordt nageleefd.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Back-up, Bewaarbeleid]
tags: [oefenopdracht, oefening, bewaartermijn, schema, naleving, back-up, beleid]
labs: [Windows Server 2022 VM, Windows Server Backup, Eisen voor de bewaartermijn, Back-upschema]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je stelt een bewaarbeleid op dat past bij de eisen uit de opdracht en controleert of het wordt nageleefd.

## De opdracht

1. Stel een schema voor dagelijkse en wekelijkse back-ups op.
2. Bepaal de bewaartermijn per type back-up.
3. Controleer per week of de back-ups aanwezig zijn.
4. Beschrijf wat je doet als een back-up mislukt.

## Beoordelingscriteria

- Het schema en de bewaartermijn komen overeen met de eisen.
- De controle van de naleving is vastgelegd.
- Het verslag beschrijft de actie bij een mislukte back-up.

## Verwachte uitkomst

Een bewaarbeleid en een controleverslag.

> [!VERIFIEER] Oefensjabloon zonder bron. De bewaartermijn volgt uit de eisen van de opdracht, niet uit deze tekst.
---
id: oefen-wsrv-updates-onderhoudsvenster
title: Oefenopdracht: kritieke updates op een server plannen met een herstartvenster
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefenopdracht waarin je een onderhoudsvenster plant voor het installeren van updates op een server met een terugvalplan.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Updates, Onderhoud]
tags: [oefenopdracht, oefening, updates, onderhoudsvenster, herstart, terugvalplan, server]
labs: [Windows Server 2022 VM, Domeincontroller VM, Back-up van de server, Onderhoudsvenster uit de opdracht]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je plant het installeren van updates op een server zodat de dienst zo min mogelijk verstoord wordt.

## De opdracht

1. Bepaal het onderhoudsvenster uit de opdracht.
2. Maak een back-up voordat de update wordt geïnstalleerd.
3. Beschrijf de volgorde van de servers, met de domeincontroller als laatste.
4. Beschrijf het terugvalplan als een herstart niet lukt.

## Beoordelingscriteria

- Het venster en de volgorde zijn vastgelegd.
- Er is een back-up voor de update gemaakt.
- Het terugvalplan is concreet beschreven.

## Verwachte uitkomst

Een onderhoudsplan voor de servers.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de volgorde van de servers met de afhankelijkheden in jouw omgeving.
