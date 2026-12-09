---
id: oefen-sec-wachtwoordbeleid-win
title: "Oefenopdracht: Wachtwoordbeleid controleren op Windows"
category: oefenopdrachten
subcategory: Wachtwoorden en accounts
description: Leer het actieve wachtwoordbeleid van een Windows-computer lezen en vergelijken met de eisen van je organisatie.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [oefenopdracht, oefening, wachtwoordbeleid, accountvergrendeling, wachtwoordlengte, accounts, beveiliging, verdediging]
labs: [Windows 10 of 11 client, PowerShell, Eigen testcomputer met gewone gebruikersaccount, Beleidsdocument van je organisatie]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert het actieve wachtwoordbeleid van een Windows-computer lezen en beoordelen tegen de eisen van je organisatie.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit en noteer de minimale wachtwoordlengte, de maximale wachtwoordleeftijd en de drempel voor accountvergrendeling.
3. Vergelijk de waarden met je beleidsdocument en markeer elk verschil.
4. Schrijf in een notitie op welke waarde je zou aanpassen en waarom. Wijzig het beleid zelf niet.

Vlag: safe (alleen lezen).

```text
net accounts
```

## Beoordelingscriteria
- Alle waarden zijn overgenomen uit de uitvoer van het commando, niet uit het hoofd.
- Elk verschil met het beleid is benoemd en onderbouwd.
- Er is geen instelling gewijzigd.

## Verwachte uitkomst
Je hebt een korte lijst met afwijkingen van het wachtwoordbeleid, klaar om met een beheerder te bespreken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-lokale-accounts
title: "Oefenopdracht: Lokale gebruikersaccounts inventariseren"
category: oefenopdrachten
subcategory: Wachtwoorden en accounts
description: Maak een overzicht van de lokale accounts op een Windows-computer en beoordeel welke ongebruikt of onbekend zijn.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [oefenopdracht, oefening, lokale-accounts, inventarisatie, ongebruikte-accounts, accounts, beveiliging, verdediging]
labs: [Windows 10 of 11 client, PowerShell, Eigen testcomputer met gewone gebruikersaccount]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke lokale accounts op een computer bestaan, of ze zijn ingeschakeld en wanneer ze voor het laatst zijn gebruikt.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit om alle lokale accounts op te vragen.
3. Noteer per account de naam, of het account is ingeschakeld en de laatste aanmelding.
4. Markeer accounts die je niet herkent of die al maanden niet zijn gebruikt, en zet ze op een lijst voor de beheerder.

Vlag: safe (alleen lezen).

```text
Get-LocalUser | Select-Object Name, Enabled, LastLogon
```

## Beoordelingscriteria
- De lijst bevat alle lokale accounts uit de uitvoer, inclusief uitgeschakelde accounts.
- Elk verdacht of ongebruikt account heeft een korte motivatie.
- Je hebt geen account aangepast, uitgeschakeld of verwijderd.

## Verwachte uitkomst
Je hebt een inventarislijst van lokale accounts met een korte beoordeling per account, die je kunt bespreken met de beheerder.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-wachtwoord-leeftijd-linux
title: "Oefenopdracht: Wachtwoordverloop van een Linux-account controleren"
category: oefenopdrachten
subcategory: Wachtwoorden en accounts
description: Lees bij een Linux-account wanneer het wachtwoord is gewijzigd en wanneer het verloopt, en beoordeel of dat past bij het beleid.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, chage]
tags: [oefenopdracht, oefening, wachtwoordverloop, chage, linux-accounts, beleid, beveiliging, verdediging]
labs: [Linux VM met eigen gebruikersaccount, Terminal met chage, Beleidsdocument met wachtwoordeisen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert het wachtwoordverloop van een Linux-account lezen en vergelijken met het wachtwoordbeleid van je organisatie.

## De opdracht
1. Open een terminal op je eigen testsysteem met het account waarvan je het verloop wilt bekijken.
2. Voer het commando hieronder uit. Het toont de laatste wijziging, het verloop en de inactiviteitstermijn van je eigen account.
3. Vergelijk de maximale leeftijd en de waarschuwingstermijn met je beleidsdocument.
4. Noteer de afwijkingen en welke instelling de beheerder zou moeten aanpassen. Wijzig zelf niets.

Vlag: safe (alleen lezen van het eigen account).

```text
chage -l $USER
```

## Beoordelingscriteria
- De uitvoer is volledig overgenomen, met de datums zoals het systeem ze toont.
- Elk verschil met het beleid is benoemd, inclusief de gewenste waarde.
- Er is geen wachtwoord ingevoerd of gewijzigd.

## Verwachte uitkomst
Je hebt een korte vergelijking van het wachtwoordverloop met het beleid, en een lijst met instellingen om te bespreken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-beheerders-groep
title: "Oefenopdracht: Ledenlijst van de beheerdersgroep controleren"
category: oefenopdrachten
subcategory: Wachtwoorden en accounts
description: Controleer op een Windows-computer welke accounts lokale beheerdersrechten hebben en of elk lid daar recht op heeft.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell]
tags: [oefenopdracht, oefening, beheerdersrechten, lokale-groepen, privileges, accounts, beveiliging, verdediging]
labs: [Windows 10 of 11 client, PowerShell, Documentatie met beheerdersafspraken]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de leden van de lokale beheerdersgroep controleren, zodat alleen bevoegde accounts beheerdersrechten hebben.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit om de leden van de groep Administrators te tonen.
3. Vergelijk de lijst met de afspraken in je eigen documentatie: welke accounts horen daar thuis, en welke niet?
4. Noteer accounts die niet in de afspraken staan, zoals een gebruikersaccount dat je niet herkent of een gedeeld account. Verwijder niets zelf.

Vlag: safe (alleen lezen).

```text
net localgroup Administrators
```

## Beoordelingscriteria
- Alle leden uit de uitvoer staan in je overzicht, inclusief groepen die als lid zijn toegevoegd.
- Elk account is beoordeeld als wel of niet passend bij de afspraken.
- Je hebt de groep niet gewijzigd.

## Verwachte uitkomst
Je hebt een overzicht van beheerdersaccounts met een oordeel per account, klaar om met de beheerder te bespreken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-mislukte-aanmeldingen
title: "Oefenopdracht: Mislukte aanmeldingen in het Windows-beveiligingslog lezen"
category: oefenopdrachten
subcategory: Logging en detectie
description: Lees recente mislukte aanmeldingen uit het Windows-beveiligingslog en beschrijf wat ze betekenen voor je detectie.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Event Viewer, PowerShell]
tags: [oefenopdracht, oefening, eventlog, mislukte-aanmelding, event-4625, logging, detectie, verdediging]
labs: [Windows 10 of 11 client met beheerdersrechten, PowerShell als beheerder, Windows-beveiligingslog met gebeurtenissen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert mislukte aanmeldingen herkennen in het Windows-beveiligingslog en begrijpen welke gegevens je daarvoor nodig hebt.

## De opdracht
1. Open PowerShell als beheerder op je eigen testcomputer. Lezen uit het beveiligingslog vereist verhoogde rechten.
2. Voer het commando hieronder uit. Het toont de laatste twintig gebeurtenissen met id 4625, de code voor een mislukte aanmelding.
3. Noteer het tijdstip, de accountnaam en het aanmeldtype uit de berichttekst van de eerste drie gebeurtenissen.
4. Beschrijf in een paar zinnen wanneer zo'n reeks een alarm zou moeten geven, bijvoorbeeld meerdere mislukte pogingen op korte tijd.

Vlag: admin (verhoogde rechten nodig, alleen lezen).

```text
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} -MaxEvents 20 | Format-Table TimeCreated, Message -Wrap
```

## Beoordelingscriteria
- De genoteerde tijdstippen en accountnamen komen overeen met de uitvoer.
- De drempel voor een alarm is concreet beschreven, met aantal pogingen en tijdsvenster.
- Er zijn geen instellingen of logbestanden gewijzigd.

## Verwachte uitkomst
Je kunt een reeks mislukte aanmeldingen lezen en hebt een eerste alarmregel geformuleerd voor je eigen omgeving.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-linux-journal
title: "Oefenopdracht: Waarschuwingen en fouten uit het Linux-journaal filteren"
category: oefenopdrachten
subcategory: Logging en detectie
description: Filter recente waarschuwingen en fouten uit het systeemjournaal van Linux en beoordeel welke daarvan aandacht vragen.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, journalctl, systemd]
tags: [oefenopdracht, oefening, journalctl, systemd, waarschuwingen, logging, detectie, verdediging]
labs: [Ubuntu Server 22.04 VM, Terminal met journalctl, Systemd als dienstbeheer]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert het systeemjournaal van Linux filteren op waarschuwingen en fouten, zodat je snel ziet wat aandacht nodig heeft.

## De opdracht
1. Open een terminal op je eigen testsysteem.
2. Voer het commando hieronder uit. Het toont alle meldingen van ernst waarschuwing of hoger uit het afgelopen uur.
3. Groepeer de meldingen per onderdeel of dienst en tel hoeveel keer elk voorkomt.
4. Kies de twee meldingen die je het meeste zorgen baren en beschrijf wat je zou nakijken.

Vlag: safe (alleen lezen).

```text
journalctl --since "1 hour ago" -p warning
```

## Beoordelingscriteria
- De filtertijd en het ernstniveau staan in je verslag, zodat de selectie herhaalbaar is.
- Elke gekozen melding is met tijdstip en onderdeel genoemd.
- Je hebt geen logs verwijderd of bijgesneden.

## Verwachte uitkomst
Je hebt een beknopt overzicht van waarschuwingen met twee concrete vervolgstappen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-logcapaciteit
title: "Oefenopdracht: Grootte en bewaarbeleid van het Windows-beveiligingslog controleren"
category: oefenopdrachten
subcategory: Logging en detectie
description: Controleer hoe groot het Windows-beveiligingslog mag worden en hoe het vol raakt, zodat relevante gebeurtenissen niet verloren gaan.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Event Viewer, PowerShell]
tags: [oefenopdracht, oefening, eventlog, logcapaciteit, bewaarbeleid, logging, detectie, verdediging]
labs: [Windows 10 of 11 client, PowerShell]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de maximale grootte en het overschrijfgedrag van het beveiligingslog lezen, zodat je weet hoeveel historie je bewaart.

## De opdracht
1. Open PowerShell op je eigen testcomputer.
2. Voer het commando hieronder uit om de instellingen van het beveiligingslog op te vragen.
3. Noteer de maximale grootte, de logmodus en het aantal opgeslagen gebeurtenissen.
4. Bereken hoeveel dagen historie het log ongeveer bevat, op basis van het aantal gebeurtenissen per dag in je eigen omgeving. Benoem een advies voor de beheerder.

Vlag: safe (alleen lezen).

```text
Get-WinEvent -ListLog Security | Select-Object LogName, MaximumSizeInBytes, LogMode, RecordCount
```

## Beoordelingscriteria
- De waarden uit de uitvoer zijn overgenomen, met eenheden erbij.
- De berekening van de bewaartermijn is aannemelijk en staat in het verslag.
- Er is geen logsetting gewijzigd.

## Verwachte uitkomst
Je weet hoeveel historie het beveiligingslog bewaart en hebt een advies voor de maximale grootte.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-laatste-aanmeldingen
title: "Oefenopdracht: Laatste inlogsessies op een Linux-systeem vastleggen"
category: oefenopdrachten
subcategory: Logging en detectie
description: Maak een overzicht van de laatste inlogsessies op een Linux-systeem en herken sessies die buiten de normale tijden vallen.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, last]
tags: [oefenopdracht, oefening, inlogsessies, aanmeldingen, tijdlijn, logging, detectie, verdediging]
labs: [Linux VM met inlogsessies, Terminal met last]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de laatste inlogsessies van een Linux-systeem lezen en daarin afwijkingen van het normale gebruik herkennen.

## De opdracht
1. Open een terminal op je eigen testsysteem.
2. Voer het commando hieronder uit. Het toont de laatste twintig inlogsessies met gebruiker, terminal, bron en tijdstip.
3. Markeer sessies buiten werktijd, sessies vanaf een onbekend adres en sessies van accounts die je niet verwacht.
4. Beschrijf in een zin welke afwijking je zou laten onderzoeken en waarom.

Vlag: safe (alleen lezen).

```text
last -n 20
```

## Beoordelingscriteria
- Het overzicht bevat de twintig sessies uit de uitvoer, zonder selectie vooraf.
- Elke markering heeft een reden die je kunt uitleggen.
- Er zijn geen sessies beëindigd en geen accounts aangepast.

## Verwachte uitkomst
Je hebt een tijdlijn van recente inlogsessies met een lijst van afwijkingen die je wilt nakijken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-firewallprofielen
title: "Oefenopdracht: Windows-firewallprofielen en standaardacties controleren"
category: oefenopdrachten
subcategory: Firewall en poorten
description: Controleer of het Windows-firewallprofiel actief is en welke standaardactie inkomend verkeer krijgt.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows Defender Firewall, PowerShell]
tags: [oefenopdracht, oefening, windows-firewall, firewallprofiel, inkomend-verkeer, poorten, beveiliging, verdediging]
labs: [Windows 10 of 11 client, PowerShell]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de drie firewallprofielen van Windows lezen en controleren of de standaardinstellingen overeenkomen met je beleid.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit om de profielen Domain, Private en Public te tonen.
3. Controleer per profiel of het ingeschakeld is en wat de standaardactie voor inkomend verkeer is.
4. Noteer welke profielen afwijken van je beleid en welke wijziging de beheerder zou moeten doorvoeren. Pas zelf niets aan.

Vlag: safe (alleen lezen).

```text
Get-NetFirewallProfile | Format-Table Name, Enabled, DefaultInboundAction
```

## Beoordelingscriteria
- Alle drie de profielen staan in je overzicht, ook als ze uitgeschakeld zijn.
- Elke afwijking is benoemd met de huidige en gewenste waarde.
- Er is geen firewallregel of profiel gewijzigd.

## Verwachte uitkomst
Je hebt een overzicht van de firewallprofielen met een lijst van afwijkingen voor de beheerder.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-luisterende-poorten
title: "Oefenopdracht: Luisterende poorten op de eigen computer inventariseren"
category: oefenopdrachten
subcategory: Firewall en poorten
description: Maak een lijst van poorten waarop de eigen Windows-computer luistert en koppel elke poort aan het proces dat hem gebruikt.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, netstat]
tags: [oefenopdracht, oefening, luisterende-poorten, netwerkverbindingen, processen, firewall, beveiliging, verdediging]
labs: [Windows 10 of 11 client, PowerShell]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke poorten de eigen computer openzet en welk proces daarop luistert, zodat je onverwachte diensten kunt herkennen.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit. Het toont alle TCP-poorten in de status Listen met het bijbehorende proces-id.
3. Zoek het proces-id op met Get-Process en noteer de naam van het programma per poort.
4. Markeer poorten die je niet herkent of die niet nodig zijn. Dit is een lijst op je eigen computer, geen scan van andere systemen.

Vlag: safe (alleen lezen).

```text
Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess
```

## Beoordelingscriteria
- Elke luisterende poort uit de uitvoer staat in je lijst, met het bijbehorende proces.
- Onbekende poorten zijn voorzien van een vervolgstap, zoals opzoeken of blokkeren.
- Er zijn geen processen gestopt en geen regels aangepast.

## Verwachte uitkomst
Je hebt een lijst van luisterende poorten met de programma's erbij, en een lijst van poorten om te controleren.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-ufw-regels
title: "Oefenopdracht: Ufw-regels op een Linux-firewall controleren"
category: oefenopdrachten
subcategory: Firewall en poorten
description: Lees de actieve ufw-firewallregels op een Linux-systeem en beoordeel of elke open poort nodig is.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, ufw]
tags: [oefenopdracht, oefening, ufw, firewallregels, poorten, netwerkbeveiliging, beleid, verdediging]
labs: [Ubuntu Server 22.04 VM, ufw geinstalleerd en actief, Sudo-rechten op eigen testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de actieve firewallregels van ufw lezen en controleren of elke opengezette poort een duidelijke reden heeft.

## De opdracht
1. Open een terminal op je eigen testsysteem. Het commando vraagt verhoogde rechten.
2. Voer het commando hieronder uit om de status en de regels van ufw te tonen.
3. Noteer per regel de poort, het protocol, de bron en de richting.
4. Zet elke regel in een van drie groepen: nodig, twijfel of onnodig. Geef bij twijfel aan wat je wilt nagaan.

Vlag: admin (verhoogde rechten nodig, alleen lezen).

```text
sudo ufw status verbose
```

## Beoordelingscriteria
- Elke regel uit de uitvoer is in je overzicht opgenomen en ingedeeld.
- Bij elke regel die je nodig vindt, staat de reden erbij.
- Er zijn geen regels toegevoegd, verwijderd of gewijzigd.

## Verwachte uitkomst
Je hebt een beoordeeld overzicht van de ufw-regels met een lijst van regels om te bespreken of te verwijderen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-ss-poorten
title: "Oefenopdracht: Open TCP- en UDP-poorten op Linux documenteren"
category: oefenopdrachten
subcategory: Firewall en poorten
description: Leg vast welke TCP- en UDP-poorten een Linux-systeem open heeft en welke dienst erop draait, als basis voor firewallbeleid.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, ss]
tags: [oefenopdracht, oefening, open-poorten, ss, netwerkdiensten, firewall, documentatie, verdediging]
labs: [Ubuntu Server 22.04 VM, Terminal met ss, Firewallbeleid als vergelijkingsbasis]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de luisterende poorten van een Linux-systeem vastleggen, zodat je firewallbeleid aansluit op de echte situatie.

## De opdracht
1. Open een terminal op je eigen testsysteem.
2. Voer het commando hieronder uit. Het toont alle luisterende TCP- en UDP-poorten met het proces erbij, als dat zichtbaar is.
3. Maak een tabel met poort, protocol, adres en dienst.
4. Vergelijk de tabel met je firewallbeleid en noteer poorten die in het beleid ontbreken of niet nodig zijn.

Vlag: safe (alleen lezen). Zonder verhoogde rechten zijn niet alle procesnamen zichtbaar.

```text
ss -tulpn
```

## Beoordelingscriteria
- De tabel bevat alle luisterende poorten uit de uitvoer, zonder weglating.
- Elke poort die niet in het beleid staat, is apart benoemd.
- Het overzicht is op je eigen systeem gemaakt en er is niets extern gescand.

## Verwachte uitkomst
Je hebt een documentatietabel van open poorten die je als basis voor het firewallbeleid kunt gebruiken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-updatehistorie
title: "Oefenopdracht: Recente Windows-updates controleren"
category: oefenopdrachten
subcategory: Kwetsbaarheden en patchen
description: Controleer welke beveiligingsupdates een Windows-computer recent heeft gekregen en wanneer, zodat je achterstand zichtbaar wordt.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows Update, PowerShell]
tags: [oefenopdracht, oefening, windows-update, hotfix, patchbeheer, kwetsbaarheden, beveiliging, verdediging]
labs: [Windows 10 of 11 client, PowerShell]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de recent geïnstalleerde updates van Windows lezen en bepalen hoe lang het laatste beveiligingsupdate geleden is.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit om de tien meest recente updates te tonen, gesorteerd op installatiedatum.
3. Noteer de datum van de laatste installatie en het nummer van elke update.
4. Bereken hoeveel dagen geleden de laatste update is en vergelijk dat met de termijn in je patchbeleid.

Vlag: safe (alleen lezen).

```text
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10 HotFixID, Description, InstalledOn
```

## Beoordelingscriteria
- De tien updates uit de uitvoer staan in je overzicht, met datum en nummer.
- De berekening van de leeftijd van de laatste update is correct en staat erbij.
- Je hebt geen update geïnstalleerd of teruggedraaid.

## Verwachte uitkomst
Je weet hoe actueel de computer is en of de patchtermijn wordt gehaald.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-apt-updates
title: "Oefenopdracht: Beschikbare beveiligingsupdates op Debian of Ubuntu controleren"
category: oefenopdrachten
subcategory: Kwetsbaarheden en patchen
description: Lijst de pakketten met beschikbare updates op een Debian- of Ubuntu-systeem en bepaal welke beveiligingsupdates eerst moeten.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, apt]
tags: [oefenopdracht, oefening, apt, pakketupdates, beveiligingsupdates, patchbeheer, kwetsbaarheden, verdediging]
labs: [Ubuntu Server 22.04 VM, Sudo-rechten op eigen testsysteem, Internettoegang voor pakketbronnen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke pakketten op een Debian- of Ubuntu-systeem een update wachten, zodat je beveiligingsupdates kunt prioriteren.

## De opdracht
1. Open een terminal op je eigen testsysteem.
2. Ververs eerst de lijst met pakketbronnen met een update, zodat de informatie actueel is. Dit vraagt verhoogde rechten.
3. Voer het commando hieronder uit om de pakketten met een beschikbare update te tonen.
4. Markeer pakketten met een beveiligingsbron in de naam, zoals een bron met het achtervoegsel security. Zet die bovenaan je lijst.

Vlag: safe (alleen lezen, na het verversen van de bronnen).

```text
apt list --upgradable
```

## Beoordelingscriteria
- De lijst is gemaakt na het verversen van de pakketbronnen, en dat staat in je verslag.
- Beveiligingsupdates staan apart en bovenaan.
- Er is geen pakket geïnstalleerd of geüpgraded.

## Verwachte uitkomst
Je hebt een geprioriteerde lijst van pakketupdates, met de beveiligingsupdates eerst.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-software-inventaris
title: "Oefenopdracht: Softwareinventaris van een Windows-computer maken"
category: oefenopdrachten
subcategory: Kwetsbaarheden en patchen
description: Maak een lijst van geïnstalleerde software op een Windows-computer, zodat verouderde programma's met kwetsbaarheden zichtbaar worden.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, winget]
tags: [oefenopdracht, oefening, softwareinventaris, winget, verouderde-software, patchbeheer, kwetsbaarheden, verdediging]
labs: [Windows 10 of 11 client, winget]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een softwareinventaris maken, als basis om verouderde programma's op te sporen die kwetsbaarheden kunnen bevatten.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit om de geïnstalleerde programma's met hun versie te tonen.
3. Sla de uitvoer op in een tekstbestand in je eigen documentatiemap, zodat je later kunt vergelijken.
4. Kies de drie programma's die naar je weten het langst niet zijn bijgewerkt, en noteer welke versie je daarvoor verwacht.

Vlag: safe (alleen lezen).

```text
winget list
```

## Beoordelingscriteria
- De inventaris bevat alle programma's uit de uitvoer, inclusief versienummers.
- De gekozen drie programma's zijn onderbouwd en niet willekeurig.
- Er is geen programma geïnstalleerd, bijgewerkt of verwijderd.

## Verwachte uitkomst
Je hebt een vergelijkbare softwareinventaris en een korte lijst van programma's die om een update vragen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-kwetsbaarheden-prioriteren
title: "Oefenopdracht: Kwetsbaarheden prioriteren op ernst en bereik"
category: oefenopdrachten
subcategory: Kwetsbaarheden en patchen
description: Rangschik gevonden kwetsbaarheden op ernst en bereikbaarheid, zodat patches eerst gaan waar het risico het grootst is.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [CVSS, Patchbeheer]
tags: [oefenopdracht, oefening, cvss, prioriteren, patchbeheer, risicoanalyse, kwetsbaarheden, verdediging]
labs: [Tekstverwerker of spreadsheet, Fictieve lijst met vijf kwetsbaarheden, CVSS-scoretabel als naslag]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert kwetsbaarheden rangschikken op basis van ernst en bereikbaarheid, in plaats van alleen op de ernstscore.

## De opdracht
1. Maak een tabel met vijf fictieve kwetsbaarheden in een eigen testdocument. Geef per regel een CVSS-score, het aangetaste systeem en of het systeem van buitenaf bereikbaar is.
2. Verhoog de prioriteit van kwetsbaarheden op systemen die van buitenaf bereikbaar zijn, en verlaag die van systemen zonder netwerkverbinding.
3. Zet de tabel in de volgorde van aanpak en noteer per regel de reden van de plaats.
4. Bespreek in een paar zinnen waarom een score van 9,0 op een geïsoleerd systeem soms lager gaat dan een score van 7,5 op een publieke server.

## Beoordelingscriteria
- De volgorde is consistent met de regels uit stap 2 en is per regel te verklaren.
- Elke kwetsbaarheid heeft een score, een systeem en een bereikbaarheidsoordeel.
- De oefening gebruikt fictieve gegevens en raakt geen echte systemen aan.

## Verwachte uitkomst
Je hebt een geprioriteerde patchlijst waarin bereikbaarheid en ernst samen zijn afgewogen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-incident-logboek
title: "Oefenopdracht: Een incidentlogboek opstellen tijdens een beveiligingsincident"
category: oefenopdrachten
subcategory: Incidentrespons
description: Leg tijdens een beveiligingsincident elke gebeurtenis, beslissing en handeling vast in een logboek met tijdstempels.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Incidentregistratie, Tijdlijn]
tags: [oefenopdracht, oefening, incidentlogboek, tijdlijn, incidentrespons, documentatie, beveiliging, verdediging]
labs: [Tekstverwerker of spreadsheet, Fictief incidentscenario]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert tijdens een incident een logboek bijhouden, zodat de tijdlijn later reconstrueerbaar is voor de analyse.

## De opdracht
1. Maak een tabel met de kolommen tijdstip, bron, gebeurtenis, handeling en verantwoordelijke. Gebruik een eigen testdocument.
2. Speel een fictief scenario af in drie fasen: een melding van een verdachte aanmelding, een besluit om een account te blokkeren, en een herstel. Noteer elke stap met tijdstip.
3. Noteer bij elke beslissing wie hem nam en op basis van welke informatie.
4. Controleer of de tijdlijn zonder gaten te volgen is en of elke handeling een tijdstip heeft.

## Beoordelingscriteria
- Elke fase van het scenario heeft minstens een regel met een tijdstip.
- Elke beslissing vermeldt de verantwoordelijke en de onderbouwing.
- Het logboek bevat geen oordelen zonder feiten.

## Verwachte uitkomst
Je hebt een sluitende tijdlijn van een fictief incident die je als sjabloon voor echte incidenten kunt gebruiken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-processen-triage
title: "Oefenopdracht: Verdachte processen op een Windows-computer triageren"
category: oefenopdrachten
subcategory: Incidentrespons
description: Bekijk de processen met het hoogste verbruik op een Windows-computer en bepaal of een proces onderzocht moet worden, zonder het te stoppen.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Taakbeheer, PowerShell]
tags: [oefenopdracht, oefening, processen, triage, incidentonderzoek, verdachte-software, incidentrespons, verdediging]
labs: [Windows 10 of 11 client, PowerShell, Taakbeheer]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert actieve processen triageren, zodat je snel onderscheidt tussen normaal gedrag en een proces dat nader onderzocht moet worden.

## De opdracht
1. Open PowerShell als gewone gebruiker op je eigen testcomputer.
2. Voer het commando hieronder uit om de tien processen met het hoogste CPU-verbruik te tonen.
3. Zoek per proces op of het bij het besturingssysteem of bij een bekend programma hoort.
4. Noteer processen die je niet herkent en zet ze op een lijst voor onderzoek. Stop niets zelf; het doel is alleen triage.

Vlag: safe (alleen lezen).

```text
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU
```

## Beoordelingscriteria
- De tien processen uit de uitvoer staan in je overzicht, met naam en proces-id.
- Elk onbekend proces heeft een concrete vervolgstap, zoals de installatielocatie nakijken.
- Er is geen proces gestopt of bestand verwijderd.

## Verwachte uitkomst
Je hebt een triagelijst van processen met een onderscheid tussen bekend, onbekend en nader te onderzoeken.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-testaccount-blokkeren
title: "Oefenopdracht: Een testaccount tijdelijk blokkeren bij een vermoedelijk misbruik"
category: oefenopdrachten
subcategory: Incidentrespons
description: Oefen het blokkeren van een account op een eigen testcomputer, inclusief het controleren van het resultaat en het terugdraaien.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Lokale gebruikers]
tags: [oefenopdracht, oefening, account-blokkeren, testaccount, incidentrespons, accounts, beveiliging, verdediging]
labs: [Windows 10 of 11 client met beheerdersrechten, PowerShell als beheerder, Testomgeving met een niet-productie account testgebruiker]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een account snel blokkeren bij een vermoedelijk misbruik en die handeling weer ongedaan maken, zonder een productieaccount te raken.

## De opdracht
1. Maak op je eigen testcomputer een testaccount aan met de naam testgebruiker. Gebruik daarvoor een wachtwoord dat je zelf kiest en noteert in je eigen beheerder.
2. Blokkeer het testaccount met het commando hieronder. Dit vraagt verhoogde rechten en wijzigt de accountstatus.
3. Controleer met Get-LocalUser of de status Enabled op False staat.
4. Schakel het testaccount weer in met Enable-LocalUser en verwijder het daarna als je het niet meer nodig hebt.

Vlag: change en admin (wijzigt de accountstatus, alleen op het testaccount).

```text
Disable-LocalUser -Name "testgebruiker"
```

## Beoordelingscriteria
- Het blokkeren en het herstellen zijn beide aantoonbaar gecontroleerd met de uitvoer.
- Er is alleen het testaccount gewijzigd, geen ander account.
- Het verslag beschrijft de volgorde van handelingen en de reden voor elke stap.

## Verwachte uitkomst
Je hebt een account geblokkeerd en hersteld, en weet hoe je dat in een echt incident veilig en controleerbaar doet.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sec-back-up-herstel
title: "Oefenopdracht: Herstel van een back-up als onderdeel van incidentrespons"
category: oefenopdrachten
subcategory: Incidentrespons
description: Controleer of een back-up na een incident bruikbaar is door een herstel op een apart testsysteem uit te voeren en het resultaat vast te leggen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Back-up, Herstelprocedure]
tags: [oefenopdracht, oefening, back-up, herstel, incidentrespons, continuiteit, beveiliging, verdediging]
labs: [Apart testsysteem, Back-up van een eigen bestand of map, Lege testmap als herstelbestemming]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een back-up controleren op bruikbaarheid, omdat een back-up pas telt als het herstel ook werkt.

## De opdracht
1. Kies een recente back-up van een bestand of map die je zelf hebt aangemaakt. Gebruik een apart testsysteem, niet je productieomgeving.
2. Herstel de back-up volledig naar een lege testmap en noteer de duur en eventuele foutmeldingen.
3. Vergelijk het herstelde resultaat met het origineel, bijvoorbeeld aan de hand van bestandsnamen en groottes.
4. Noteer wat er ontbreekt of afwijkt, en welke aanpassing de herstelprocedure nodig heeft.

## Beoordelingscriteria
- Het herstel is uitgevoerd op een apart testsysteem en is met tijdstip vastgelegd.
- De vergelijking met het origineel is volledig en de afwijkingen zijn benoemd.
- De productiedata is niet overschreven.

## Verwachte uitkomst
Je weet of je back-up na een incident bruikbaar is, en hebt een lijst met verbeterpunten voor de herstelprocedure.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
