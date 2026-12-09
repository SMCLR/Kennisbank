---
id: oefen-win-unattend-installatie
title: Oefenopdracht: Windows 11 installeren met een unattend-bestand voor 10 clients
category: oefenopdrachten
subcategory: Client-installatie
description: Oefenopdracht waarin je een antwoordbestand schrijft zodat tien clients zonder handmatige tussenstappen worden geïnstalleerd.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Unattend.xml]
tags: [oefenopdracht, oefening, unattend, antwoordbestand, installatie, geautomatiseerd, windows 11]
labs: [Windows 11 installatie-ISO, Virtuele machine voor de testinstallatie, Teksteditor voor unattend.xml, Lijst van de tien clients]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je automatiseert de installatie van een groep clients met een antwoordbestand. Zo maak je een installatie herhaalbaar en vastgelegd.

## De opdracht

1. Schrijf een antwoordbestand `unattend.xml` met taal, regio, schijfindeling en accountinstellingen.
2. Zet de standaard lokale beheerder niet met een wachtwoord in platte tekst in het bestand.
3. Test het bestand op één virtuele machine voordat je het op tien clients gebruikt.
4. Beschrijf welke stappen na de installatie nog handmatig nodig zijn.

## Beoordelingscriteria

- Het antwoordbestand is geldig en de installatie loopt zonder vragen af.
- Er staan geen wachtwoorden in platte tekst in het bestand of in het verslag.
- Het verslag noemt de testresultaten en de handmatige stappen.

## Verwachte uitkomst

Een werkend antwoordbestand, een testverslag van één virtuele machine en een lijst met de tien clients die je hebt geïnstalleerd.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de opbouw van het antwoordbestand tegen de versie van Windows die je gebruikt.
---
id: oefen-win-referentie-image-sysprep
title: Oefenopdracht: een referentie-image voorbereiden met Sysprep
category: oefenopdrachten
subcategory: Client-installatie
description: Oefenopdracht waarin je een referentiecomputer generaliseert met Sysprep, zodat hij als basis voor meerdere clients kan dienen.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Sysprep, DISM]
tags: [oefenopdracht, oefening, sysprep, referentie-image, generaliseren, imaging, dism]
labs: [Windows 10/11 client VM, Snapshot of kopie van de VM, Sysprep (ingebouwd in Windows)]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je bereidt een referentiecomputer voor zodat zijn installatie zonder dubbele computernamen en beveiligingsidentifiers op andere computers gezet kan worden.

## De opdracht

1. Installeer Windows met de gewenste software en instellingen op een virtuele machine.
2. Verwijder tijdelijke bestanden en zet de computer klaar voor generalisatie.
3. Voer Sysprep uit met de optie om te generaliseren en af te sluiten.
4. Leg uit waarom je de machine niet opnieuw opstart in de normale modus.

## Beoordelingscriteria

- Je gebruikt de juiste Sysprep-opties en legt de keuze uit.
- Je beschrijft wat generaliseren wel en niet verwijdert.
- Je houdt een kopie of snapshot aan voordat je Sysprep uitvoert.

## Verwachte uitkomst

Een afgesloten referentiecomputer en een verslag met de Sysprep-stappen en de reden voor elke keuze.

```cmd change admin
C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown
```

> [!VERIFIEER] Oefensjabloon zonder bron. Sysprep past de huidige staat van de machine aan; werk op een kopie.
---
id: oefen-win-activatie-controleren
title: Oefenopdracht: Windows-activatie en productsleutel controleren op meerdere clients
category: oefenopdrachten
subcategory: Client-installatie
description: Oefenopdracht waarin je de activatiestatus van een groep clients controleert en een afwijking verklaart.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, PowerShell]
tags: [oefenopdracht, oefening, activatie, licentie, productsleutel, slmgr, controle]
labs: [Windows 10/11 client VM, Lijst van meerdere clients, Beheerdersaccount op elke client]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je controleert of alle clients geactiveerd zijn en legt uit wat je doet als dat niet zo is.

## De opdracht

1. Controleer de activatiestatus op één client met het systeemcommando.
2. Leg de uitvoer uit: welke editie, welk kanaal en welke status.
3. Maak een lijst van clients met een afwijkende status.
4. Beschrijf hoe je een afwijking oplost zonder een sleutel in het verslag te zetten.

## Beoordelingscriteria

- Je leest de activatiestatus correct uit de uitvoer.
- Je noemt geen volledige productsleutel in het verslag.
- Je onderscheidt een ontbrekende licentie van een tijdelijk probleem.

## Verwachte uitkomst

Een overzicht van alle clients met activatiestatus en een korte verklaring per afwijking.

```cmd safe
slmgr /xpr
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de uitvoer van dit commando op je eigen Windows-versie.
---
id: oefen-win-schijf-bitlocker-laptop
title: Oefenopdracht: schijfindeling en BitLocker inschakelen op een nieuwe laptop
category: oefenopdrachten
subcategory: Client-installatie
description: Oefenopdracht waarin je een nieuwe laptop inricht met een juiste schijfindeling en versleuteling van de systeemschijf.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, BitLocker, Schijfbeheer]
tags: [oefenopdracht, oefening, bitlocker, versleuteling, schijf, laptop, herstelsleutel]
labs: [Windows 10/11 Pro of Enterprise VM, Virtuele schijf met systeempartitie, Virtuele TPM-chip]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je beveiligt een nieuwe laptop met BitLocker en legt vast hoe de herstelsleutel wordt bewaard.

## De opdracht

1. Controleer de schijfindeling en de grootte van de systeempartitie.
2. Schakel BitLocker in op de systeemschijf.
3. Bewaar de herstelsleutel op een manier die je in het verslag beschrijft, zonder de sleutel zelf te kopiëren.
4. Controleer de status van de versleuteling.

## Beoordelingscriteria

- De systeemschijf is versleuteld en de status is in het verslag vastgelegd.
- De herstelsleutel is veilig bewaard en staat niet in het verslag.
- Je beschrijft wat je doet als de herstelsleutel nodig is.

## Verwachte uitkomst

Een versleutelde systeemschijf en een verslag met de stappen en de bewaarlocatie van de herstelsleutel.

```powershell safe
Get-BitLockerVolume
```

> [!VERIFIEER] Oefensjabloon zonder bron. BitLocker vereist een editie die het ondersteunt; controleer dit voor je begint.
---
id: oefen-win-lokale-gebruikers-rollen
title: Oefenopdracht: lokale gebruikers en groepen inrichten volgens een rollenlijst
category: oefenopdrachten
subcategory: Gebruikers en profielen
description: Oefenopdracht waarin je gebruikers en groepen aanmaakt op basis van een gegeven rollenlijst en de rechten controleert.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Lokale gebruikers]
tags: [oefenopdracht, oefening, gebruikers, groepen, rollen, rechten, lokale accounts]
labs: [Windows 10/11 client VM, Rollenlijst met gebruikers en groepen, Beheerdersaccount op de client]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je richt de gebruikersaccounts van een werkstation in volgens een vaste rollenlijst, zodat iedereen alleen de rechten heeft die hij nodig heeft.

## De opdracht

1. Lees de rollenlijst met gebruikersnamen, rollen en groepen.
2. Maak de groepen aan die in de lijst staan.
3. Maak de gebruikers aan en voeg ze toe aan de juiste groep.
4. Controleer of er geen gebruiker in de groep Administrators staat die daar niet hoort.

## Beoordelingscriteria

- De accounts komen overeen met de rollenlijst.
- Er zitten geen extra gebruikers in de groep Administrators.
- Het verslag bevat de controle van de groepsleden.

## Verwachte uitkomst

Een overzicht van gebruikers en groepen dat overeenkomt met de rollenlijst.

```powershell safe
Get-LocalGroupMember -Group 'Administrators'
```

> [!VERIFIEER] Oefensjabloon zonder bron. De cmdlets zijn beschikbaar in Windows PowerShell 5.1 en PowerShell 7 op Windows 10/11.
---
id: oefen-win-profielmap-documenten
title: Oefenopdracht: omleiding van de map Documenten instellen en controleren
category: oefenopdrachten
subcategory: Gebruikers en profielen
description: Oefenopdracht waarin je de map Documenten van een gebruiker naar een gedeelde locatie laat wijzen en de omleiding aantoont.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Mapomleiding, SMB]
tags: [oefenopdracht, oefening, profiel, mapomleiding, documenten, smb share, gedeelde map]
labs: [Windows Server met bestandsshare, Windows 10/11 client VM, Testgebruiker, Gedeelde map met NTFS-rechten]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je laat de gebruikersmap Documenten op een gedeelde locatie staan, zodat bestanden bij een computerwissel behouden blijven.

## De opdracht

1. Maak een gedeelde map aan op de server en stel de NTFS-rechten in voor de gebruiker.
2. Stel de omleiding van de map Documenten in voor één testgebruiker.
3. Maak een testbestand aan en controleer dat het op de gedeelde map staat.
4. Beschrijf wat er gebeurt als de share niet bereikbaar is.

## Beoordelingscriteria

- De omleiding is ingesteld en het testbestand staat op de gedeelde locatie.
- De rechten geven alleen de eigenaar toegang.
- Het verslag beschrijft het gedrag bij een storing.

## Verwachte uitkomst

Een werkende omleiding voor één testgebruiker en een verslag met de testresultaten.

> [!VERIFIEER] Oefensjabloon zonder bron. De instelling loopt via Groepsbeleid; controleer het pad en de naam van de instelling in jouw versie.
---
id: oefen-win-wachtwoordbeleid-rapport
title: Oefenopdracht: wachtwoordbeleid op een client controleren en rapporteren
category: oefenopdrachten
subcategory: Gebruikers en profielen
description: Oefenopdracht waarin je het lokale wachtwoordbeleid van een client uitleest en afwijkingen van de norm in een rapport zet.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, Accountbeleid]
tags: [oefenopdracht, oefening, wachtwoordbeleid, accountbeleid, rapport, norm, controle]
labs: [Windows 10/11 client VM, Norm voor het wachtwoordbeleid, Beheerdersaccount op de client]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je leest het wachtwoordbeleid van een client uit en vergelijkt het met een gegeven norm.

## De opdracht

1. Lees de instellingen voor minimale lengte, geschiedenis en maximale leeftijd uit.
2. Vergelijk ze met de norm in de opdracht.
3. Noteer per instelling of hij voldoet en welke correctie nodig is.
4. Beschrijf waarom een norm verschilt per organisatie.

## Beoordelingscriteria

- Je leest de juiste waarden uit de uitvoer.
- Je vergelijkt elk punt met de norm en noteert afwijkingen.
- Je wijzigt het beleid niet zonder dat de opdracht dat vraagt.

## Verwachte uitkomst

Een rapport met de instellingen, de norm en een oordeel per instelling.

```cmd safe
net accounts
```

> [!VERIFIEER] Oefensjabloon zonder bron. Op een domeinclient geldt een ander beleid dan lokaal; noem dat in het verslag.
---
id: oefen-win-ntfs-rechten-werkstation
title: Oefenopdracht: NTFS-rechten op een gedeelde map op een werkstation instellen
category: oefenopdrachten
subcategory: Gebruikers en profielen
description: Oefenopdracht waarin je rechten op een map instelt volgens het principe van minste rechten en de resultaten controleert.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, NTFS, icacls]
tags: [oefenopdracht, oefening, ntfs, rechten, icacls, minste rechten, map]
labs: [Windows 10/11 client VM, Twee testgebruikers, Map met testbestand]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je geeft alleen de gebruikers toegang die in de opdracht staan, zonder overbodige rechten.

## De opdracht

1. Maak een map aan met een testbestand.
2. Schakel overerving uit en verwijder de brede rechten van de groep Users.
3. Geef de gewenste gebruiker of groep leesrechten en de auteur wijzigingsrechten.
4. Controleer de rechten en test de toegang met een tweede gebruiker.

## Beoordelingscriteria

- De rechten voldoen aan de opdracht en zijn gecontroleerd.
- De test met een tweede gebruiker is vastgelegd.
- Je legt uit waarom je overerving hebt uitgeschakeld.

## Verwachte uitkomst

Een map met alleen de gevraagde rechten en een verslag van de controle.

```cmd safe
icacls "C:\Werk\Gedeeld" /inheritance:r
```

> [!VERIFIEER] Oefensjabloon zonder bron. Let op: als je overerving uitschakelt, kan de toegang van beheerders ook wegvallen.
---
id: oefen-win-statisch-ip-connectiviteit
title: Oefenopdracht: een vast IP-adres instellen en de connectiviteit aantonen
category: oefenopdrachten
subcategory: Netwerk op de client
description: Oefenopdracht waarin je een werkstation een vast adres geeft en de verbinding met de gateway en het netwerk aantoont.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, TCP/IP, CMD]
tags: [oefenopdracht, oefening, ip-adres, statisch, gateway, ping, connectiviteit]
labs: [Windows 10/11 client VM, Adresplan met IP-adressen, Gateway in het netwerk, Tweede apparaat in het netwerk]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je stelt een vast IP-adres in en toont aan dat het werkstation het netwerk en de gateway bereikt.

## De opdracht

1. Lees de huidige instellingen uit met het systeemcommando.
2. Stel het IP-adres, het subnetmasker, de gateway en de DNS-server in volgens het adresplan.
3. Test de verbinding met de gateway en een ander apparaat in het netwerk.
4. Leg vast welke instellingen je hebt gewijzigd.

## Beoordelingscriteria

- De instellingen komen overeen met het adresplan.
- De verbindingstest slaagt en is vastgelegd.
- Je noemt wat je zou doen als de test mislukt.

## Verwachte uitkomst

Een werkstation met een vast adres en een verslag met de instellingen en de testresultaten.

```cmd safe
ipconfig /all
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik in een oefenopstelling alleen adressen uit het adresplan van de opdracht.
---
id: oefen-win-dns-storing-client
title: Oefenopdracht: DNS-problemen op een client oplossen met nslookup en ipconfig
category: oefenopdrachten
subcategory: Netwerk op de client
description: Oefenopdracht waarin je een naam die niet wordt opgelost systematisch onderzoekt en de oorzaak vastlegt.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, DNS, nslookup, ipconfig]
tags: [oefenopdracht, oefening, dns, nslookup, ipconfig, flushdns, oplossen, storing]
labs: [Windows 10/11 client VM, Netwerk met DNS-server, Tweede DNS-server ter vergelijking]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je onderzoekt waarom een computernaam niet wordt opgelost en beschrijft de oorzaak in een logische volgorde.

## De opdracht

1. Controleer welke DNS-server de client gebruikt.
2. Zoek de naam op met de DNS-server van de client en met een andere DNS-server.
3. Bekijk de lokale DNS-cache en test opnieuw.
4. Beschrijf de oorzaak en de oplossing.

## Beoordelingscriteria

- De onderzoeksstappen volgen een logische volgorde.
- Je vergelijkt de resultaten van twee DNS-servers.
- De oorzaak en de oplossing zijn helder beschreven.

## Verwachte uitkomst

Een verslag met de onderzoeksstappen, de uitvoer van de tests en de oorzaak.

```cmd safe
nslookup naam.voorbeeld.local
```

```cmd safe
ipconfig /displaydns
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik in de opdracht alleen de namen van de oefenopstelling.
---
id: oefen-win-netwerkschijf-koppelen
title: Oefenopdracht: een netwerkschijf koppelen en de toegang testen
category: oefenopdrachten
subcategory: Netwerk op de client
description: Oefenopdracht waarin je een gedeelde map als netwerkschijf koppelt en de toegang met verschillende accounts test.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, SMB, net use]
tags: [oefenopdracht, oefening, netwerkschijf, net use, smb, toegang, map koppelen]
labs: [Windows 10/11 client VM, Gedeelde map op een server, Twee testaccounts met verschillende rechten]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je koppelt een gedeelde map als netwerkschijf en controleert of de juiste gebruikers er toegang toe hebben.

## De opdracht

1. Koppel de gedeelde map aan een vrije schijfletter.
2. Test het lezen en schrijven van een bestand.
3. Herhaal de test met een gebruiker die geen toegang mag hebben.
4. Verklaar de resultaten van beide tests.

## Beoordelingscriteria

- De schijf is gekoppeld en de toegang klopt met de rechten.
- Beide tests zijn vastgelegd.
- Je legt uit wat een weigering betekent.

## Verwachte uitkomst

Een gekoppelde netwerkschijf en een verslag met twee tests.

```cmd safe
net use Z: \\server\gedeeld /persistent:yes
```

> [!VERIFIEER] Oefensjabloon zonder bron. Vervang de servernaam door die van de oefenopstelling.
---
id: oefen-win-vpn-verbinding
title: Oefenopdracht: een VPN-verbinding instellen en de verbinding controleren
category: oefenopdrachten
subcategory: Netwerk op de client
description: Oefenopdracht waarin je een VPN-verbinding op een werkstation instelt en controleert of het verkeer naar het bedrijfsnetwerk loopt.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, VPN, PowerShell]
tags: [oefenopdracht, oefening, vpn, verbinding, tunnel, controle, remote werken]
labs: [Windows 10/11 client VM, VPN-gegevens uit de opdracht, Interne testserver]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je richt een VPN-verbinding in en laat zien dat het verkeer naar het bedrijfsnetwerk via de tunnel loopt.

## De opdracht

1. Maak de VPN-verbinding aan met de gegevens uit de opdracht.
2. Verbind en controleer of het werkstation een adres uit het bedrijfsnetwerk heeft.
3. Test de bereikbaarheid van één interne server.
4. Beschrijf hoe je de verbinding verbreekt en controleert dat het verkeer weer buiten de tunnel gaat.

## Beoordelingscriteria

- De verbinding komt tot stand en is getest.
- Je controleert het adres en de route.
- Je noemt geen wachtwoorden in het verslag.

## Verwachte uitkomst

Een werkende VPN-verbinding en een verslag met de tests.

```powershell safe
Get-VpnConnection
```

> [!VERIFIEER] Oefensjabloon zonder bron. De instellingen verschillen per VPN-product; controleer de opdracht.
---
id: oefen-win-updatering-plannen
title: Oefenopdracht: updates controleren en een updatering plannen
category: oefenopdrachten
subcategory: Updates en beheer
description: Oefenopdracht waarin je clients in fasen bijwerkt en een plan opstelt met een testgroep en een hersteltijd.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows Update, Groepsbeleid, Updatering]
tags: [oefenopdracht, oefening, updates, updatering, testgroep, fasering, patchen]
labs: [Overzicht van de clients, Testgroep van clients, Windows Update-instellingen of Groepsbeleid]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je maakt een updateplan waarin een kleine testgroep eerst de updates krijgt en de rest later.

## De opdracht

1. Maak drie ringen: een testgroep, een pilotgroep en de rest van de clients.
2. Stel per ring een datum en een wachttijd voor.
3. Beschrijf wat je doet als een update problemen geeft in de testgroep.
4. Leg vast hoe je terugdraaien of uitstellen regelt.

## Beoordelingscriteria

- Het plan bevat drie ringen met datum en wachttijd.
- Het plan beschrijft wat er gebeurt bij problemen in de testgroep.
- Het plan is haalbaar binnen de opdracht.

## Verwachte uitkomst

Een updateplan met ringen, planning en een beschreven terugvalroute.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de functies voor fasering in de versie van Windows die je gebruikt.
---
id: oefen-win-update-rapport
title: Oefenopdracht: Windows Update-status en installatiegeschiedenis rapporteren
category: oefenopdrachten
subcategory: Updates en beheer
description: Oefenopdracht waarin je de updatestatus van clients ophaalt en een rapport maakt van ontbrekende en mislukte updates.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Updates]
tags: [oefenopdracht, oefening, updatestatus, rapport, geschiedenis, hotfix, mislukt]
labs: [Windows 10/11 client VM, PowerShell als beheerder, Map voor het CSV-bestand]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je leest de updategeschiedenis van een client uit en zet de mislukte en ontbrekende updates in een rapport.

## De opdracht

1. Haal de lijst met geïnstalleerde hotfixes op.
2. Haal de updategeschiedenis op en filter op mislukte installaties.
3. Maak een CSV-bestand met de bevindingen.
4. Schrijf per mislukte update één zin over de vervolgstap.

## Beoordelingscriteria

- Het rapport bevat de juiste gegevens uit de geschiedenis.
- Mislukte updates zijn gefilterd en beschreven.
- Het CSV-bestand is leesbaar en heeft kolomkoppen.

## Verwachte uitkomst

Een CSV-rapport met de updatestatus en een verslag van de bevindingen.

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10
```

> [!VERIFIEER] Oefensjabloon zonder bron. De geschiedenis is per Windows-versie anders; controleer de bronnen in jouw omgeving.
---
id: oefen-win-software-uitrollen
title: Oefenopdracht: software uitrollen met winget of een MSI-bestand
category: oefenopdrachten
subcategory: Updates en beheer
description: Oefenopdracht waarin je één programma op meerdere clients installeert en de installatie per client controleert.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, winget, MSI]
tags: [oefenopdracht, oefening, software, uitrollen, winget, msi, installatie, controle]
labs: [Windows 10/11 client VM, winget of MSI-bestand, Lijst met clients]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je rolt één programma uit en controleert per client of de installatie is gelukt.

## De opdracht

1. Kies het programma en de installatiemethode uit de opdracht.
2. Installeer het programma op één testclient en noteer de stappen.
3. Herhaal de installatie op de overige clients via een script of beheertool.
4. Controleer per client of het programma aanwezig is en de juiste versie heeft.

## Beoordelingscriteria

- De installatie werkt op de testclient en de rest is gecontroleerd.
- De controle per client staat in het verslag.
- Je legt uit waarom je deze installatiemethode kiest.

## Verwachte uitkomst

Een overzicht van de clients met de geïnstalleerde versie.

```cmd safe
winget list --name "Voorbeeld"
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik alleen pakketten die in de opdracht staan.
---
id: oefen-win-beheerpakket-groep-clients
title: Oefenopdracht: een beheerpakket maken voor een groep clients
category: oefenopdrachten
subcategory: Updates en beheer
description: Oefenopdracht waarin je een pakket maakt dat een vaste reeks beheerstappen op een groep clients uitvoert.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Beheerscript]
tags: [oefenopdracht, oefening, beheerpakket, script, groep clients, herhaalbaar, idempotent]
labs: [Windows 10/11 client VM, PowerShell-editor, Testclient]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je bundelt een vaste reeks beheerstappen in één script dat je op een groep clients kunt draaien zonder dat het iets dubbel doet.

## De opdracht

1. Schrijf een script dat de stappen uit de opdracht uitvoert.
2. Zorg dat het script veilig opnieuw kan draaien.
3. Voeg een testmodus toe die niets wijzigt.
4. Test het script op één client en beschrijf het resultaat.

## Beoordelingscriteria

- Het script draait herhaalbaar zonder fouten of dubbele wijzigingen.
- Er is een testmodus en die is gebruikt.
- Het verslag beschrijft de testresultaten.

## Verwachte uitkomst

Een script met een korte handleiding en een testverslag.

> [!VERIFIEER] Oefensjabloon zonder bron. Test het script altijd op één client voordat je het op een groep draait.
---
id: oefen-win-trage-pc-onderzoek
title: Oefenopdracht: een trage pc onderzoeken met Taakbeheer en Prestatiemonitor
category: oefenopdrachten
subcategory: Storingen oplossen
description: Oefenopdracht waarin je de oorzaak van een trage pc onderzoekt met de ingebouwde hulpmiddelen en een advies opstelt.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Taakbeheer, Prestatiemonitor]
tags: [oefenopdracht, oefening, trage pc, prestaties, cpu, geheugen, schijf, taakbeheer]
labs: [Windows 10/11 client VM, Taakbeheer en Prestatiemonitor, Schrijfbare map voor het verslag]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je onderzoekt een trage pc systematisch en komt tot een onderbouwd advies.

## De opdracht

1. Bekijk in Taakbeheer welke processen de meeste CPU, geheugen of schijf gebruiken.
2. Noteer de waarden over een periode van vijf minuten.
3. Bepaal de bottleneck: processor, geheugen of schijf.
4. Schrijf een advies met één concrete maatregel.

## Beoordelingscriteria

- De metingen zijn over een periode genomen en vastgelegd.
- De bottleneck is onderbouwd met de metingen.
- Het advies is concreet en uitvoerbaar.

## Verwachte uitkomst

Een verslag met metingen, de bottleneck en een advies.

> [!VERIFIEER] Oefensjabloon zonder bron. De drempelwaarden voor een bottleneck zijn afhankelijk van de hardware.
---
id: oefen-win-herstel-opstartprobleem
title: Oefenopdracht: een pc die niet opstart herstellen met herstelopties
category: oefenopdrachten
subcategory: Storingen oplossen
description: Oefenopdracht waarin je een pc die niet meer opstart herstelt met de herstelomgeving en de stappen vastlegt.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Herstelomgeving, Opstartherstel]
tags: [oefenopdracht, oefening, opstartprobleem, herstel, herstelomgeving, opstartherstel, storing]
labs: [Windows 10/11 VM met opstartprobleem, Herstelschijf of installatie-ISO, Back-up van de gegevens]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je herstelt een pc die niet opstart en legt elke stap vast zodat de oorzaak herleidbaar is.

## De opdracht

1. Start de herstelomgeving.
2. Probeer eerst opstartherstel en noteer het resultaat.
3. Bekijk de logbestanden van het herstel.
4. Beschrijf de oorzaak en wat je hebt gewijzigd.

## Beoordelingscriteria

- De herstelstappen volgen een logische volgorde.
- Het resultaat van elke stap is genoteerd.
- Je beschrijft wat je hebt gewijzigd en waarom.

## Verwachte uitkomst

Een herstelde pc en een verslag van de stappen.

> [!VERIFIEER] Oefensjabloon zonder bron. Maak eerst een back-up van de gegevens voordat je herstelt.
---
id: oefen-win-gebeurtenislogboek-storing
title: Oefenopdracht: het gebeurtenislogboek gebruiken om een storing te verklaren
category: oefenopdrachten
subcategory: Storingen oplossen
description: Oefenopdracht waarin je het gebeurtenislogboek doorzoekt op een storing en een tijdlijn opstelt.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Gebeurtenislogboek, PowerShell]
tags: [oefenopdracht, oefening, gebeurtenislogboek, event log, tijdlijn, storing, analyse]
labs: [Windows 10/11 client VM, Gebeurtenislogboek met het tijdvak, PowerShell]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je zoekt in het gebeurtenislogboek naar de gebeurtenissen rond een storing en zet ze in een tijdlijn.

## De opdracht

1. Bepaal het tijdvak van de storing uit de opdracht.
2. Zoek in het logboek System en Application binnen dat tijdvak naar fouten en waarschuwingen.
3. Zet de relevante gebeurtenissen in een tijdlijn.
4. Verklaar de storing aan de hand van de tijdlijn.

## Beoordelingscriteria

- Het tijdvak is gebruikt en de gebeurtenissen staan in een tijdlijn.
- De verklaring steunt op de gevonden gebeurtenissen.
- Je onderscheidt oorzaak van gevolg.

## Verwachte uitkomst

Een tijdlijn met de relevante gebeurtenissen en een verklaring van de storing.

```powershell safe
Get-WinEvent -LogName System -MaxEvents 50 | Where-Object LevelDisplayName -eq 'Error'
```

> [!VERIFIEER] Oefensjabloon zonder bron. Gebruik de tijdzone en het tijdvak uit de opdracht.
---
id: oefen-win-schijfcontrole-sfc
title: Oefenopdracht: een schijfcontrole en SFC-scan uitvoeren en de resultaten verklaren
category: oefenopdrachten
subcategory: Storingen oplossen
description: Oefenopdracht waarin je systeembestanden controleert en de uitvoer van de controles verklaart.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, SFC, DISM, CHKDSK]
tags: [oefenopdracht, oefening, sfc, dism, chkdsk, systeembestanden, schijfcontrole, herstel]
labs: [Windows 10/11 client VM, Beheerderscommandoprompt, Installatie-ISO voor DISM]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel

Je controleert systeembestanden en de schijf en legt uit wat de uitvoer betekent.

## De opdracht

1. Voer een SFC-scan uit en noteer de melding.
2. Voer bij een beschadiging de DISM-herstelbewerking uit.
3. Controleer de schijf met een alleen-lezen controle.
4. Verklaar de resultaten en bepaal of een vervolgstap nodig is.

## Beoordelingscriteria

- De meldingen van SFC en DISM zijn juist geïnterpreteerd.
- De schijfcontrole is alleen-lezen uitgevoerd tenzij de opdracht anders vraagt.
- Het verslag bevat een vervolgstap.

## Verwachte uitkomst

Een verslag met de uitvoer van de controles en een uitleg van de meldingen.

```cmd admin safe
sfc /scannow
```

```cmd admin safe
chkdsk C:
```

> [!VERIFIEER] Oefensjabloon zonder bron. Een reparatie met parameters zoals /f kan een herstart vereisen; lees de meldingen goed.
