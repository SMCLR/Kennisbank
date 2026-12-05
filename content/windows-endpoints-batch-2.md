---
id: windows-winre-advanced-startup-openen
title: Windows Recovery Environment openen en oriënteren
category: windows
subcategory: Herstel
description: Open WinRE en kies een passende hersteloptie zonder direct gegevens te wissen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, WinRE]
tags: [winre, herstel, opstarten]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Windows Recovery Environment | https://support.microsoft.com/en-us/windows/experience/backup-recovery/windows-recovery-environment | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik Windows Recovery Environment wanneer Windows niet normaal start of wanneer je Startup Repair, herstelpunten of geavanceerde opstartopties nodig hebt. WinRE is een startpunt voor diagnose; de aanwezige opties verschillen per apparaat en beheerbeleid.

## Stappen

1. Als Windows nog werkt, open Instellingen > Systeem > Herstel en kies bij Geavanceerd opstarten voor Nu opnieuw opstarten.
2. Bij het aanmeldscherm kun je Shift ingedrukt houden terwijl je Aan/uit > Opnieuw opstarten kiest.
3. Kies Probleemoplossing en lees de beschrijving van elke optie voordat je verdergaat. Gebruik eerst de minst ingrijpende passende optie.

## Controle

Noteer welke optie je hebt gekozen en of Windows daarna normaal start. Controleer bij een versleuteld apparaat vooraf dat de BitLocker-herstelsleutel beschikbaar is.

> [!LET OP] Reset, herstel en firmwareopties kunnen instellingen of toegang veranderen. Onderbreek een lopend herstel niet.

---
id: windows-veilige-modus-onderzoek
title: Veilige modus gebruiken voor clientdiagnose
category: windows
subcategory: Herstel
description: Gebruik Veilige modus om te bepalen of een driver of app het normale starten verstoort.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Veilige modus]
tags: [veilige modus, driver, opstarten]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Windows Recovery Environment | https://support.microsoft.com/en-us/windows/experience/backup-recovery/windows-recovery-environment | official | 2026-12-01
---
## Wanneer gebruik je dit

Veilige modus start Windows met een beperkte set drivers en services. Gebruik dit als het probleem na aanmelden optreedt of wanneer een recente driver of app normale start blokkeert. Het is een diagnose, geen permanente werkomgeving.

## Stappen

1. Open WinRE via Instellingen > Systeem > Herstel > Geavanceerd opstarten.
2. Kies Probleemoplossing > Geavanceerde opties > Opstartinstellingen > Opnieuw opstarten.
3. Kies Veilige modus; kies de netwerkvariant alleen wanneer netwerktoegang nodig is.
4. Test of dezelfde fout optreedt en noteer welke recente wijziging eraan voorafging. Verwijder niet meerdere onderdelen tegelijk.

## Controle

Start daarna normaal opnieuw op en controleer of het probleem terugkeert. Als het alleen in normale modus voorkomt, onderzoek dan eerst recente drivers, services en opstartapps.

> [!LET OP] Veilige modus kan netwerk- en beveiligingsmogelijkheden beperken. Installeer er geen willekeurige diagnoseprogramma's.

---
id: windows-herstelstation-usb-maken
title: Een Windows-herstelstation op USB voorbereiden
category: windows
subcategory: Herstel
description: Maak vooraf herstelmedia en voorkom dat de gekozen USB-schijf per ongeluk wordt gewist.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, WinRE, USB]
tags: [herstelstation, usb, herstel]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Recovery Drive | https://support.microsoft.com/en-us/windows/experience/backup-recovery/recovery-drive | official | 2026-12-01
---
## Wanneer gebruik je dit

Een herstelstation kan WinRE en Windows-herstelbestanden beschikbaar maken als de interne Windows-installatie niet start. Maak het terwijl de pc werkt en bewaar het gelabeld bij het apparaat waarvoor het is gemaakt.

## Stappen

1. Zoek in Start naar Herstelstation en open de ingebouwde wizard.
2. Lees de melding zorgvuldig. De USB-schijf wordt gewist; kopieer eerst alle bestanden ervan.
3. Selecteer de optie om systeembestanden mee te nemen als die beschikbaar is, sluit een lege USB-schijf aan en controleer de stationsletter en capaciteit.
4. Voltooi de wizard en noteer voor welk apparaat en welke Windows-installatie de media is gemaakt.

## Controle

Controleer dat Windows de USB als herstelstation herkent en bewaar daarnaast een afzonderlijke back-up van persoonlijke bestanden. Herstelmedia bevat die bestanden niet.

> [!WAARSCHUWING] Een herstelbewerking vanaf USB kan apps, instellingen en bestanden verwijderen. Start die alleen met een passend herstelplan.

---
id: windows-reset-pc-keuze
title: Reset deze pc kiezen zonder gegevens te verwarren
category: windows
subcategory: Herstel
description: Vergelijk de resetopties en bereid back-up en BitLocker-toegang voor.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Herstel]
tags: [reset, herstel, back-up]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Reset your PC | https://support.microsoft.com/en-us/windows/experience/backup-recovery/reset-your-pc | official | 2026-12-01
---
## Wanneer gebruik je dit

Reset deze pc installeert Windows opnieuw en kan helpen bij hardnekkige softwareproblemen. Kies de optie pas nadat minder ingrijpende diagnose en een actuele back-up zijn overwogen.

## Keuze

- Mijn bestanden behouden bewaart persoonlijke bestanden, maar verwijdert apps en instellingen.
- Alles verwijderen wist persoonlijke bestanden, apps en instellingen; kies dit alleen bij een bewuste herinstallatie of overdracht.
- Cloud downloaden haalt een verse Windows-kopie op; lokaal opnieuw installeren gebruikt bestanden op het apparaat.

## Voorbereiding en controle

Bewaar belangrijke bestanden buiten het apparaat, noteer apps en licenties die opnieuw nodig zijn en zorg dat de BitLocker-herstelsleutel beschikbaar is. Houd de pc op stroom en onderbreek het resetproces niet als het scherm tijdelijk zwart wordt. Controleer na afloop aanmelden, netwerk, apparaatbeheer en zakelijke beheersoftware.

> [!WAARSCHUWING] “Mijn bestanden behouden” is geen back-up en bewaart geen geïnstalleerde apps.

---
id: windows-quick-machine-recovery-client
title: Quick Machine Recovery beoordelen bij startproblemen
category: windows
subcategory: Herstel
description: Beoordeel wanneer Quick Machine Recovery een passende automatische herstelroute is.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Windows, WinRE]
tags: [quick machine recovery, qmr, opstarten]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Quick Machine Recovery in Windows | https://support.microsoft.com/en-us/windows/experience/backup-recovery/quick-machine-recovery-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Quick Machine Recovery kan Windows 11 helpen bij herhaalde startproblemen waarvoor Microsoft een bekende hersteloplossing aanbiedt. De functie garandeert geen reparatie en is afhankelijk van apparaatconfiguratie, netwerktoegang en organisatiebeleid.

## Stappen

1. Noteer wanneer het opstartprobleem begon en welke wijziging eraan voorafging.
2. Als Windows werkt, controleer Instellingen > Systeem > Herstel > Quick Machine Recovery en of de functie door beleid wordt beheerd.
3. In WinRE staat de optie onder Probleemoplossing > Geavanceerde opties wanneer deze beschikbaar is.
4. Laat het apparaat op stroom en verbind het met een ondersteund netwerk als herstel online moet zoeken.

## Controle

Na een automatische reparatie controleer je herhaaldelijk normaal opstarten en meld je eventuele resterende fout aan IT. Als geen oplossing beschikbaar is, kies je een andere herstelroute.

> [!LET OP] Gebruik reset of herinstallatie niet als vervanging voor de automatische controle; die kan gegevens wissen.

---
id: windows-opstartapps-uitschakelen
title: Opstartapps beoordelen zonder essentiële software uit te schakelen
category: windows
subcategory: Prestaties
description: Verminder onnodige opstartbelasting en behoud apps die voor beveiliging of werk nodig zijn.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Taakbeheer]
tags: [opstartapps, prestaties, aanmelden]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Configure Startup applications in Windows | https://support.microsoft.com/en-au/windows/experience/startup-boot/configure-startup-applications-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Apps die automatisch starten kunnen de aanmeldtijd en achtergrondbelasting verhogen. Gebruik de lijst om herkenbare, niet-essentiële apps te beoordelen wanneer een pc traag opstart.

## Stappen

1. Open Instellingen > Apps > Opstarten of Taakbeheer > Opstart-apps.
2. Sorteer of bekijk de vermelde impact, maar behandel die alleen als aanwijzing; hoge impact zegt niet of de app overbodig is.
3. Zoek de uitgever en functie van elke app op. Laat beveiligingssoftware, apparaatstuurprogrammahulpmiddelen en verplichte bedrijfssoftware ongemoeid.
4. Schakel één bekende, niet-kritieke app uit en herstart om het effect te vergelijken.

## Controle

Controleer of aanmelden sneller wordt en of synchronisatie, meldingen en randapparatuur nog werken. Zet de app weer aan als een benodigde functie ontbreekt.

> [!LET OP] Verwijder geen onbekende opstartvermelding uit het register als eerste stap.

---
id: windows-opslagopruiming-storage-sense
title: Storage Sense veilig voor schijfruimte instellen
category: windows
subcategory: Opslag
description: Stel automatische opruiming in en controleer welke persoonlijke bestanden eventueel worden geraakt.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Storage Sense]
tags: [storage sense, opslag, tijdelijke bestanden]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Manage drive space with Storage Sense | https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/manage-drive-space-with-storage-sense | official | 2026-12-01
---
## Wanneer gebruik je dit

Storage Sense kan tijdelijke bestanden en geselecteerde prullenbakinhoud opruimen op de systeemschijf. Gebruik het wanneer C: weinig ruimte heeft en je eerst de automatische regels wilt begrijpen.

## Stappen

1. Open Instellingen > Systeem > Opslag > Storage Sense.
2. Controleer frequentie, prullenbaktermijn en eventuele Downloads-instelling voordat je opslaan kiest.
3. Beoordeel cloudbestanden afzonderlijk: online-only maken is iets anders dan permanent verwijderen.
4. Controleer vrije ruimte na het uitvoeren; herhaal niet blind als de ruimte niet verandert.

## Controle

Bekijk bij welke categorie de ruimte wordt gebruikt en verwijder grote persoonlijke bestanden alleen na controle van back-up en eigenaar. Storage Sense werkt standaard op de systeemschijf.

> [!WAARSCHUWING] Downloads en prullenbakinhoud kunnen verloren gaan wanneer je automatische verwijdering instelt.

---
id: windows-update-vrije-schijfruimte
title: Schijfruimte vrijmaken voor Windows Update
category: windows
subcategory: Windows Update
description: Controleer veilige opruimopties wanneer een update onvoldoende vrije ruimte meldt.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows Update, Opslag]
tags: [windows update, schijfruimte, storage sense]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Free up space for Windows updates | https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/free-up-space-for-windows-updates | official | 2026-12-01
---
## Wanneer gebruik je dit

Windows controleert vooraf of genoeg ruimte beschikbaar is voor de update. Gebruik deze route bij een opslagmelding; verwijder niet willekeurig systeemmappen of oude herstelbestanden.

## Stappen

1. Open Instellingen > Systeem > Opslag en bekijk welke categorieën ruimte innemen.
2. Open Opslagaanbevelingen of Tijdelijke bestanden en lees elke categorie voordat je opruimt.
3. Gebruik Storage Sense voor tijdelijke bestanden als de instellingen zijn beoordeeld.
4. Verplaats persoonlijke bestanden naar goedgekeurde opslag en controleer dat de kopie opent voordat je het origineel verwijdert.

## Controle

Herstart de updatecontrole nadat voldoende ruimte is vrijgekomen. Noteer welke categorie is opgeschoond en hoeveel ruimte beschikbaar is; de benodigde hoeveelheid verschilt per update en apparaat.

> [!WAARSCHUWING] Verwijder de map Windows.old of installatiebestanden niet als terugkeer naar de vorige versie nog nodig kan zijn.

---
id: windows-schijfoptimalisatie-controleren
title: Windows-schijfoptimalisatie controleren voor HDD en SSD
category: windows
subcategory: Opslag
description: Controleer de automatische optimalisatieplanning en behandel HDD en SSD passend.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Opslag]
tags: [ssd, hdd, optimaliseren, trim]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Defragment and optimize your data drives in Windows | https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/defragment-optimize-your-data-drives-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik Schijven defragmenteren en optimaliseren om de Windows-planning of status van een lokale schijf te bekijken. Windows optimaliseert HDD's en SSD's op verschillende manieren.

## Stappen

1. Zoek in Start naar Schijven defragmenteren en optimaliseren.
2. Selecteer de juiste schijf en lees mediatype, laatste uitvoering en geplande frequentie.
3. Voor een harde schijf kan analyseren helpen beoordelen of optimalisatie nodig is; voor een SSD voert Windows onderhoud uit dat past bij solid-state opslag.
4. Laat de standaardplanning staan tenzij een aantoonbare reden en beheerrichtlijn een wijziging vereisen.

## Controle

Vergelijk na optimalisatie de status en het oorspronkelijke probleem. Schijfoptimalisatie lost geen hardwarefout of structureel tekort aan capaciteit op; onderzoek zulke signalen apart.

> [!LET OP] Gebruik geen externe defragmentatietool die beweert SSD-prestaties te versnellen.

---
id: windows-storage-spaces-pool-uitbreiden
title: Storage Spaces-pool uitbreiden met controle vooraf
category: windows
subcategory: Opslag
description: Beoordeel een Windows-opslagpool en controleer bescherming voordat je schijven toevoegt of verwijdert.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Storage Spaces]
tags: [storage spaces, opslagpool, schijven]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Storage Spaces in Windows | https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/storage-spaces-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Storage Spaces bundelt fysieke schijven in een pool en kan redundantie bieden afhankelijk van de gekozen indeling. Controleer eerst de bestaande pool en het beschermingsniveau; niet elke configuratie kan een schijfuitval opvangen.

## Stappen

1. Zoek in Start naar Opslagruimten en open de huidige pool.
2. Noteer de fysieke schijven, status, vrije poolcapaciteit en gekozen resiliency.
3. Maak een afzonderlijke back-up voordat je een schijf toevoegt, verwijdert of de pool upgrade.
4. Na het toevoegen van een schijf kan optimalisatie de gegevensverdeling verbeteren; controleer beschikbare poolruimte en wizardmelding voordat je dit start.

## Controle

Wacht tot de poolstatus gezond is en vergelijk virtuele schijfcapaciteit met fysieke vrije ruimte. Test toegang tot bestanden en controleer back-upstatus.

> [!WAARSCHUWING] Verwijder een schijf niet alleen omdat zij in Verkenner zichtbaar is; controleer eerst poolstatus en herstelmogelijkheid.

---
id: windows-onedrive-sync-foutonderzoek
title: OneDrive-synchronisatiestatus stap voor stap beoordelen
category: windows
subcategory: Synchronisatie
description: Lokaliseer een OneDrive-syncfout voordat je de client opnieuw instelt.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [OneDrive, Windows]
tags: [onedrive, synchronisatie, client]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Fix OneDrive sync problems | https://support.microsoft.com/en-us/office/fix-onedrive-sync-problems-0899b115-05f7-45ec-95b2-e4cc8c4670b2 | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik dit wanneer bestanden blijven wachten, een foutpictogram tonen of op één apparaat ontbreken. Bepaal eerst of het probleem een bestand, account, verbinding of de volledige synchronisatie betreft.

## Stappen

1. Open het OneDrive-cloudpictogram en noteer account, synchronisatiestatus en eventuele melding.
2. Controleer internet, beschikbare lokale ruimte en OneDrive-opslagquota.
3. Test met een klein, nieuw bestand in de juiste synchronisatiemap en controleer of het op OneDrive op het web verschijnt.
4. Controleer of een organisatiebeleid of accountwissel de synchronisatie blokkeert voordat je afmeldt of reset.

## Controle

Vergelijk dezelfde bestandsnaam, map en account op web en client. Als alleen één bestand faalt, noteer pad, bestandstype en melding voor support.

> [!LET OP] Een reset kan syncverbindingen loskoppelen en een volledige hersynchronisatie starten.

---
id: windows-onedrive-on-demand-status
title: OneDrive-bestanden online-only en lokaal beschikbaar controleren
category: windows
subcategory: Synchronisatie
description: Herken de lokale beschikbaarheidsstatus van OneDrive-bestanden en maak bestanden offline beschikbaar.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [OneDrive, Windows]
tags: [onedrive, files on-demand, offline]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Save disk space with OneDrive Files On-Demand for Windows | https://support.microsoft.com/en-us/office/save-disk-space-with-onedrive-files-on-demand-for-windows-0e6860d3-d9f3-4971-b321-7092438fb38e | official | 2026-12-01
---
## Wanneer gebruik je dit

Files On-Demand toont cloudbestanden in Verkenner zonder dat alle inhoud lokaal hoeft te staan. Controleer de status vóór een reis, offline werk of een kopieeractie naar een apparaat zonder netwerk.

## Stappen

1. Bekijk in de OneDrive-map de statuspictogrammen en wacht tot synchronisatie klaar is.
2. Voor offline gebruik kies je in Verkenner met rechtsklik op het bestand of de map Altijd behouden op dit apparaat.
3. Wacht tot de download voltooid is en open het bestand terwijl de verbinding actief is.
4. Voor ruimtebesparing kan je later Ruimte vrijmaken kiezen voor inhoud die opnieuw online opgehaald kan worden.

## Controle

Test offline beschikbaarheid door netwerk tijdelijk uit te schakelen op een niet-kritiek bestand. Controleer dat de status niet meer aangeeft dat het alleen online staat.

> [!LET OP] Ruimte vrijmaken verwijdert de lokale kopie; zonder netwerk is het bestand dan niet toegankelijk.

---
id: windows-update-actieve-uren-client
title: Actieve uren en herstartmeldingen voor updates beheren
category: windows
subcategory: Windows Update
description: Beperk onverwachte herstarts en plan updateherstarts rond werktijden.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows Update]
tags: [actieve uren, herstart, updates]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Manage device restarts after updates | https://learn.microsoft.com/en-us/windows/deployment/update/waas-restart | official | 2026-12-01
---
## Wanneer gebruik je dit

Actieve uren helpen automatische herstarts buiten gebruikstijd te plaatsen. Ze zijn geen garantie dat een apparaat nooit opnieuw opstart; updatebeleid, deadline en beheer kunnen aanvullende regels opleggen.

## Stappen

1. Open Instellingen > Windows Update > Geavanceerde opties en zoek de instellingen voor actieve uren of herstartmeldingen.
2. Kies een periode die overeenkomt met de normale werkdag en controleer de tijdzone van de pc.
3. Bekijk of een organisatie de waarden beheert; een grijze instelling moet naar endpointbeheer worden geëscaleerd.
4. Informeer gebruikers over geplande herstarts en sla werk op voordat een deadline verstrijkt.

## Controle

Controleer Windows Update op een gevraagde herstart en bekijk of meldingen tijdig zichtbaar zijn. Vergelijk met de beheerde updateplanning als meerdere apparaten afwijken.

> [!LET OP] Actieve uren vervangen geen back-up en voorkomen geen verplichte deadlineherstart.

---
id: windows-delivery-optimization-monitor
title: Delivery Optimization-activiteit op een Windows-client controleren
category: windows
subcategory: Windows Update
description: Bekijk downloadbronnen en activiteit voordat je peerdistributie als defect aanmerkt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows Update, Delivery Optimization]
tags: [delivery optimization, updates, peering]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Configure Delivery Optimization for Windows | https://learn.microsoft.com/en-us/windows/deployment/do/delivery-optimization-configure | official | 2026-12-01
---
## Wanneer gebruik je dit

Delivery Optimization kan update- en Store-inhoud via Microsoft, cache of peers leveren. Gebruik de activiteitmonitor om vast te stellen welke bron werkelijk is gebruikt, niet om op basis van één download conclusies te trekken.

## Stappen

1. Open Instellingen > Windows Update > Geavanceerde opties > Delivery Optimization.
2. Open Activiteitenmonitor en noteer downloads van Microsoft, cache en peers plus de gemeten periode.
3. Controleer of dezelfde periode een geschikte update- of Store-download bevatte; zonder inhoud is er mogelijk geen activiteit.
4. Bij beheerde pc's vergelijk je het resultaat met de ingestelde downloadmodus en beleid van endpointbeheer.

## Controle

Herhaal de meting tijdens een bekende grote download en vergelijk zo mogelijk twee apparaten binnen hetzelfde netwerkbeleid. Escaleer met tijdstip en clientstatus.

> [!LET OP] Wijzig downloadmodus of groepsbeleid niet alleen om een grafiek met peerverkeer te krijgen.

---
id: windows-mdm-inschrijving-diagnose
title: MDM-inschrijving op een Windows-client diagnosticeren
category: windows
subcategory: Apparaatbeheer
description: Scheid account-, licentie-, beleid- en clientlogproblemen bij mislukte MDM-inschrijving.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, MDM, Intune]
tags: [mdm, enrollment, inschrijving]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Diagnose MDM enrollment failures | https://learn.microsoft.com/en-us/windows/client-management/mdm-diagnose-enrollment | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik deze volgorde als een Windows-apparaat niet automatisch of handmatig in MDM verschijnt. Een mislukking kan ontstaan door gebruikerslicentie, tenantinstelling, apparaatlimiet, beleid of netwerk.

## Stappen

1. Noteer account, tijdstip, foutmelding en of het apparaat al eerder beheerd is.
2. Laat de beheerder controleren of gebruiker en platform voor inschrijving zijn toegestaan en of automatische inschrijving is geconfigureerd.
3. Open Logboeken > Applications and Services Logs > Microsoft > Windows > DeviceManagement-Enterprise-Diagnostics-Provider > Admin.
4. Vergelijk succesvolle of mislukte inschrijfevents met het exacte tijdstip en geef de foutcode door aan endpointbeheer.

## Controle

Controleer na herstel of het apparaat in de beheertenant verschijnt en beleid ontvangt. Herhaal inschrijving niet herhaaldelijk als al een actieve beheerrelatie bestaat.

> [!WAARSCHUWING] Verwijder geen inschrijvingssleutels of apparaatobjecten zonder beheerplan; dat kan bestaande beheer verbreken.

---
id: windows-mdm-handmatige-synchronisatie
title: Een beheerd Windows-apparaat handmatig synchroniseren
category: windows
subcategory: Apparaatbeheer
description: Start een beleidsynchronisatie vanaf de client en controleer of beheerstatus en netwerk kloppen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, MDM]
tags: [mdm, synchroniseren, apparaatbeheer]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Diagnose MDM enrollment failures | https://learn.microsoft.com/en-us/windows/client-management/mdm-diagnose-enrollment | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik een handmatige synchronisatie wanneer een beheerd apparaat nieuw beleid of een beheeractie nog niet heeft opgehaald. Dit start geen nieuwe inschrijving en repareert geen account- of tenantfout.

## Stappen

1. Open Instellingen > Accounts > Toegang tot werk of school.
2. Selecteer de zakelijke verbinding en kies Info; gebruik Synchroniseren als de knop beschikbaar is.
3. Laat de pc online en aangesloten op stroom terwijl de aanvraag wordt verwerkt.
4. Bij ontbrekende knop of foutmelding controleer je eerst of de juiste werkaccountverbinding actief is en neem je de melding op.

## Controle

Bekijk na de synchronisatie of het verwachte beleid of de beheerstatus is bijgewerkt. Bij terugkerende fout controleert de beheerder de MDM-logboeken en tenanttoewijzing.

> [!LET OP] Ontkoppel de werkaccountverbinding niet als snelle synchronisatieoplossing; dat kan registratie en toegang beïnvloeden.

---
id: windows-dsregcmd-apparaatstatus
title: Microsoft Entra-apparaatstatus met dsregcmd lezen
category: windows
subcategory: Apparaatbeheer
description: Interpreteer de join-status uit dsregcmd voordat je opnieuw registreert of ontkoppelt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Microsoft Entra ID, dsregcmd]
tags: [dsregcmd, entra, apparaatregistratie]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Troubleshoot devices by using the dsregcmd command | https://learn.microsoft.com/en-us/entra/identity/devices/troubleshoot-device-dsregcmd | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik deze controle als een werkaccount, SSO of apparaatregistratie onverwacht werkt. De output bevat meerdere secties; bepaal eerst of het om apparaatstatus, gebruikersstatus of SSO gaat.

## Stappen

1. Open een normale opdrachtprompt in de sessie van de betrokken gebruiker.
2. Voer dsregcmd /status uit en noteer AzureAdJoined, DomainJoined en de SSO-sectie.
3. Vergelijk de waarden met het verwachte model: Entra-joined, domein-joined of hybride joined.
4. Deel DeviceId, foutfase en tijdstip veilig met beheer; plaats geen volledige uitvoer publiek.

## Controle

Bij Entra SSO controleer je ook AzureAdPrt en eventuele diagnostische tekst. Een statuswaarde alleen bewijst niet dat alle beleids- of applicatietoegang werkt.

> [!WAARSCHUWING] Gebruik dsregcmd /leave niet als diagnose; dit wijzigt apparaatregistratie en kan beheer verbreken.

---
id: windows-prt-problemen-diagnose
title: Primaire vernieuwingstokenproblemen op Windows herkennen
category: windows
subcategory: Aanmelden
description: Verzamel gerichte informatie over de Primary Refresh Token voordat je aan accounts sleutelt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Microsoft Entra ID, SSO]
tags: [prt, sso, aanmelden]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Troubleshoot primary refresh token issues on Windows devices | https://learn.microsoft.com/en-us/entra/identity/devices/troubleshoot-primary-refresh-token | official | 2026-12-01
---
## Wanneer gebruik je dit

Een ontbrekende of niet-vernieuwde Primary Refresh Token kan SSO naar zakelijke apps beïnvloeden. Controleer dit alleen in de Windows-sessie van de gebruiker met het probleem; een andere gebruiker heeft een andere SSO-status.

## Stappen

1. Noteer of het probleem alleen bij één gebruiker of ook op andere apparaten optreedt.
2. Voer dsregcmd /status uit onder die gebruikerssessie en kijk naar SSO State en AzureAdPrt.
3. Noteer recente wachtwoordwijziging, netwerk/VPN-situatie en het tijdstip van de fout.
4. Laat beheer de Microsoft Entra-diagnose volgen als de token ontbreekt of de vernieuwingspoging faalt.

## Controle

Test na herstel één zakelijke app en controleer of een herauthenticatie het probleem oplost. Bewaar correlatiegegevens voor support zonder geheimen mee te sturen.

> [!LET OP] Verwijder geen werkaccount of apparaatregistratie om een SSO-token te forceren.

---
id: windows-tijdelijk-profiel-signin
title: Tijdelijk profiel bij Windows-aanmelding veilig onderzoeken
category: windows
subcategory: Aanmelden
description: Herken een tijdelijk profiel en voorkom overschrijven of verwijderen van gebruikersbestanden.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, gebruikersprofiel]
tags: [tijdelijk profiel, aanmelden, user profile]
related: []
status: practice
errorcodes: []
source: Microsoft Support - We can't sign in to your account | https://support.microsoft.com/en-us/windows/security/identity-signin/we-can-t-sign-in-to-your-account-error-message | official | 2026-12-01
---
## Wanneer gebruik je dit

Windows kan na een profielprobleem aanmelden met een tijdelijk profiel. Het bureaublad lijkt dan leeg of wijzigingen verdwijnen na afmelden. Behandel dit als een datarisico totdat het echte profiel is teruggevonden.

## Stappen

1. Noteer de exacte melding en controleer of de verwachte documenten nog in de gebruikelijke profielmap staan.
2. Meld af en herstart normaal; controleer na aanmelden of het bekende profiel terugkeert.
3. Kopieer geen nieuwe bestanden naar een onverwachte tijdelijke locatie zonder te weten waar ze later worden opgeslagen.
4. Als de melding terugkomt, leg het tijdstip vast en laat IT profielservice- en schijffouten onderzoeken.

## Controle

Vergelijk profielpad, bureaublad en documenten met de bekende gebruikerslocatie. Maak een back-up van nieuw werk naar een goedgekeurde veilige locatie.

> [!WAARSCHUWING] Verwijder geen profielmap of ProfileList-registersleutel; dat kan herstel van gegevens bemoeilijken.

---
id: windows-user-profile-service-logboeken
title: User Profile Service-logboeken rond een fout controleren
category: windows
subcategory: Diagnose
description: Gebruik tijdstempels en profielservice-logboeken om aanmeldproblemen te lokaliseren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Event Viewer]
tags: [user profile service, event viewer, aanmelden]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Troubleshoot user profiles with events | https://learn.microsoft.com/en-us/troubleshoot/windows-server/user-profiles-and-logon/troubleshoot-user-profiles-events | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik de logboeken bij een profiel dat niet laadt, traag afmeldt of een tijdelijk profiel opent. De gebeurtenis rond de fout is vaak bruikbaarder dan een grote export van het hele logboek.

## Stappen

1. Open Logboeken en controleer in Windows-logboeken > Toepassing waarschuwingen of fouten van User Profile Service.
2. Noteer datum, tijd, gebruikerscontext en de gebeurtenisdetails die bij het symptoom horen.
3. Open Applications and Services Logs > Microsoft > Windows > User Profile Service > Operational voor aanvullend verloop.
4. Vergelijk met schijf- en aanmeldproblemen rond dezelfde tijd; escaleer terugkerende of onduidelijke events.

## Controle

Herhaal aanmelden na de correctie en kijk of nieuwe profielservicefouten verschijnen. Bewaar alleen de relevante events volgens het privacybeleid.

> [!LET OP] Schakel diagnostische logboeken niet onnodig langdurig in; ze kunnen extra gegevens vastleggen.

---
id: windows-uac-prompt-controleren
title: Een User Account Control-prompt veilig beoordelen
category: windows
subcategory: Beveiliging
description: Controleer uitgever, aanleiding en gevraagde wijziging voordat je een UAC-prompt goedkeurt.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows, UAC]
tags: [uac, administrator, beveiliging]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - User Account Control overview | https://learn.microsoft.com/en-us/windows/security/application-security/application-control/user-account-control/ | official | 2026-12-01
---
## Wanneer gebruik je dit

Een UAC-prompt betekent dat een toepassing of actie verhoogde rechten vraagt. Dat kan legitiem zijn tijdens een goedgekeurde installatie, maar bewijst niet dat de toepassing veilig is.

## Stappen

1. Controleer welke app de prompt toont, de genoemde uitgever en welke wijziging je net zelf hebt gestart.
2. Verwacht je de installatie niet, herken je de uitgever niet of startte de prompt vanzelf, kies Nee.
3. Vraag bij een zakelijke pc om de goedgekeurde softwarebron of beheerprocedure als beheerdersrechten nodig zijn.
4. Laat een beheerder de prompt beoordelen als naam, pad of handtekening afwijkt van de aanvraag.

## Controle

Start de beoogde actie opnieuw vanuit de officiële of interne softwarecatalogus en controleer dat de app normaal werkt. Noteer tijdstip en appnaam bij herhaalde onverwachte prompts.

> [!WAARSCHUWING] Schakel UAC niet uit en voer geen onbekende installer als administrator uit.

---
id: windows-credential-guard-status
title: Credential Guard-status in Windows controleren
category: windows
subcategory: Beveiliging
description: Controleer in Systeeminformatie of Credential Guard actief is en vermijd onnodige wijzigingen.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Credential Guard]
tags: [credential guard, vbs, beveiliging]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Configure Credential Guard | https://learn.microsoft.com/en-us/windows/security/identity-protection/credential-guard/configure?tabs=gpo | official | 2026-12-01
---
## Wanneer gebruik je dit

Controleer Credential Guard wanneer een beheercontrole of compatibiliteitsanalyse vraagt of Windows opgeslagen referenties isoleert. De zichtbare status kan door editie, hardware en organisatiebeleid worden bepaald.

## Stappen

1. Zoek in Start naar Systeeminformatie en open het overzicht.
2. Zoek de regel voor Virtualization-based Security Services Running en controleer of Credential Guard wordt vermeld.
3. Noteer daarnaast Windows-editie, versie en apparaatmodel voor beheer.
4. Als status ontbreekt of afwijkt van beleid, escaleer met die gegevens; verander geen register- of groepsbeleid om de status te forceren.

## Controle

Vergelijk met het endpointbeleid en herhaal controle na een herstart wanneer beheer een wijziging heeft uitgerold. Compatibiliteitsproblemen moeten per toepassing worden beoordeeld.

> [!LET OP] Credential Guard uitschakelen verlaagt bescherming van referenties en kan zakelijke beleidsregels schenden.

---
id: windows-tpm-staat-controleren
title: TPM-status controleren zonder TPM-sleutels te wissen
category: windows
subcategory: Beveiliging
description: Controleer of een TPM beschikbaar is en waarom wissen geen normale diagnosehandeling is.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, TPM, BitLocker]
tags: [tpm, security processor, bitlocker]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Trusted Platform Module overview | https://learn.microsoft.com/en-us/windows/security/hardware-security/tpm/trusted-platform-module-overview | official | 2026-12-01
---
## Wanneer gebruik je dit

TPM-status is relevant voor BitLocker, Windows Hello en apparaatbeveiliging. Windows initialiseert de TPM normaal zelf; controleer eerst status en beheer voordat je firmware-instellingen wijzigt.

## Stappen

1. Open Windows-beveiliging > Apparaatbeveiliging en bekijk de sectie Beveiligingsprocessor.
2. Open details om fabrikant, specificatieversie en eventuele statusmelding te noteren.
3. Vergelijk een ontbrekende TPM met de apparaatspecificaties en BIOS/UEFI-configuratie van de fabrikant.
4. Als de beheerinstructie vraagt om TPM te wissen, stop dan en bevestig eerst toegang tot BitLocker-sleutels en herstelplan.

## Controle

Na een goedgekeurde firmware- of beleidswijziging controleer je opnieuw de beveiligingsprocessorstatus en BitLocker-bescherming.

> [!GEVAAR] TPM wissen kan sleutels en aanmeld- of versleutelingsfunctionaliteit beïnvloeden. Doe dit nooit als routinecontrole.

---
id: windows-secure-boot-controleren
title: Secure Boot-status in Windows verifiëren
category: windows
subcategory: Beveiliging
description: Controleer de Secure Boot-status en bereid firmwarewijzigingen zorgvuldig voor.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, UEFI, Secure Boot]
tags: [secure boot, uefi, opstartbeveiliging]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Secure boot and Trusted Boot | https://learn.microsoft.com/en-us/windows/security/trusted-boot | official | 2026-12-01
---
## Wanneer gebruik je dit

Secure Boot controleert onderdelen van de opstartketen op vertrouwde handtekeningen. Controleer de status bij een beveiligingsbaseline of compatibiliteitsvraag voordat je firmware-instellingen aanpast.

## Stappen

1. Zoek naar Systeeminformatie en open het hulpprogramma.
2. Bekijk Systeemoverzicht en noteer BIOS-modus en Secure Boot-status.
3. Als Secure Boot niet wordt ondersteund of uit staat, controleer of het apparaat in UEFI-modus is en raadpleeg de OEM- of beheerinstructies.
4. Leg de huidige firmwarestatus vast voordat een goedgekeurde wijziging wordt uitgevoerd.

## Controle

Controleer na een wijziging opnieuw de status en bevestig dat Windows normaal start en BitLocker-bescherming actief blijft.

> [!WAARSCHUWING] Firmwarewijzigingen kunnen opstarten of BitLocker-herstel beïnvloeden. Wijzig Secure Boot niet zonder herstelsleutel en plan.

---
id: windows-memory-integrity-drivercompatibiliteit
title: Memory Integrity en incompatibele drivers beoordelen
category: windows
subcategory: Beveiliging
description: Onderzoek een incompatibele driverwaarschuwing voordat je Memory Integrity uitschakelt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, VBS, drivers]
tags: [memory integrity, hvci, drivercompatibiliteit]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Enable memory integrity | https://learn.microsoft.com/en-us/windows/security/hardware-security/enable-virtualization-based-protection-of-code-integrity?view=windows-11 | official | 2026-12-01
---
## Wanneer gebruik je dit

Memory Integrity beschermt kernelcode via virtualisatiebeveiliging. Een waarschuwing voor incompatibele software vraagt om gerichte drivercontrole; schakel de beveiliging niet direct uit om de melding te laten verdwijnen.

## Stappen

1. Open Windows-beveiliging > Apparaatbeveiliging > Kernisolatiedetails en noteer de genoemde driver.
2. Controleer fabrikant, model en driverdatum in Apparaatbeheer of via de officiële leverancier.
3. Zoek een compatibele update voor precies dat apparaat en test die volgens wijzigingsbeheer.
4. Als een bedrijfsapp afhankelijk is van de driver, vraag endpointbeheer om compatibiliteitsbeoordeling en uitzonderingsbeleid.

## Controle

Controleer of de waarschuwing verdwijnt en of het apparaat en de toepassing na herstart normaal werken. Leg eventuele regressie vast.

> [!WAARSCHUWING] Uitschakelen kan kernelbescherming verminderen; een verkeerde driver verwijderen kan hardwarefuncties uitschakelen.

---
id: windows-smartscreen-blokkade-onderzoeken
title: Een SmartScreen-blokkade beoordelen vóór openen
category: windows
subcategory: Beveiliging
description: Onderzoek een waarschuwing over reputatie of onbekende app zonder bescherming blind te omzeilen.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows-beveiliging, Microsoft Defender SmartScreen]
tags: [smartscreen, reputatie, downloads]
related: []
status: practice
errorcodes: []
source: Microsoft Support - App and browser control in the Windows Security App | https://support.microsoft.com/en-us/windows/security/windows-security/app-browser-control-in-the-windows-security-app | official | 2026-12-01
---
## Wanneer gebruik je dit

SmartScreen waarschuwt bij apps, bestanden of sites met een onbekende of slechte reputatie. Een waarschuwing is geen bewijs van malware, maar ook geen reden om het bestand zonder controle uit te voeren.

## Stappen

1. Noteer bestandsnaam, downloadlocatie, uitgever en de volledige waarschuwing.
2. Download opnieuw vanaf de officiële leverancier of interne softwarecatalogus; controleer dat product en versie overeenkomen met de aanvraag.
3. Laat Microsoft Defender het bestand controleren en raadpleeg Windows-beveiliging > Beveiligingsgeschiedenis.
4. Bij een zakelijke blokkade vraag je beheer om beleid en ondertekening te beoordelen in plaats van SmartScreen uit te zetten.

## Controle

Voer alleen bestanden uit die je verwachtte en waarvan herkomst en integriteit zijn gecontroleerd. Meld een vermoedelijke foutblokkade met de exacte appversie.

> [!WAARSCHUWING] Een reputatiewaarschuwing negeren kan malware of ongewenste software starten.

---
id: windows-controlled-folder-access-blokkade
title: Controlled Folder Access-blokkade voor een app oplossen
category: windows
subcategory: Beveiliging
description: Onderzoek welke app een beschermde map wil wijzigen voordat je een uitzondering toevoegt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Defender, Windows]
tags: [controlled folder access, ransomware, beveiliging]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Virus and Threat Protection in the Windows Security App | https://support.microsoft.com/en-us/windows/security/threat-malware-protection/virus-and-threat-protection-in-the-windows-security-app | official | 2026-12-01
---
## Wanneer gebruik je dit

Controlled Folder Access kan een app blokkeren die bestanden in beschermde mappen wil wijzigen. Gebruik dit als een bekende toepassing ineens niet kan opslaan, maar verifieer eerst het pad en de herkomst.

## Stappen

1. Open Windows-beveiliging > Virus- en bedreigingsbeveiliging > Ransomwarebeveiliging beheren.
2. Controleer de melding en noteer de geblokkeerde app en locatie.
3. Update de app via de officiële leverancier en test of opslaan naar een andere map werkt.
4. Voeg alleen de exacte, vertrouwde app toe via Toestaan via Controlled Folder Access wanneer de taak noodzakelijk is en beheerbeleid dit toestaat.

## Controle

Herhaal de oorspronkelijke opslagactie en controleer dat alleen de verwachte app toegang heeft. Verwijder een tijdelijke uitzondering wanneer die niet langer nodig is.

> [!WAARSCHUWING] Een toegestane app kan bestanden in beschermde mappen wijzigen; geef geen brede uitzondering aan een onbekend pad.

---
id: windows-defender-offline-scan
title: Microsoft Defender Offline-scan plannen bij hardnekkige malware
category: windows
subcategory: Beveiliging
description: Kies een offline scan wanneer een gewone scan een hardnekkige bedreiging niet kan verwijderen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Defender, Windows-beveiliging]
tags: [defender offline, malware, scan]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Virus and Threat Protection in the Windows Security App | https://support.microsoft.com/en-us/windows/security/threat-malware-protection/virus-and-threat-protection-in-the-windows-security-app | official | 2026-12-01
---
## Wanneer gebruik je dit

Een offline scan start opnieuw op en controleert het apparaat buiten de normale Windows-sessie. Overweeg dit bij een hardnekkige detectie of wanneer malware zich na een gewone scan opnieuw meldt.

## Stappen

1. Bewaar open werk en sluit apps; zorg dat voeding is aangesloten.
2. Open Windows-beveiliging > Virus- en bedreigingsbeveiliging > Scanopties.
3. Kies Microsoft Defender Offline-scan en bevestig dat de herstart nu kan plaatsvinden.
4. Wacht tot Windows na de scan terugkeert en lees daarna de scanmelding of Beveiligingsgeschiedenis.

## Controle

Als de detectie terugkomt, noteer detectienaam, locatie en actie en laat endpointbeheer beoordelen op herinfectie of aanvullende indicatoren.

> [!LET OP] De pc wordt opnieuw gestart; controleer vooraf dat BitLocker-hersteltoegang en een geschikt onderhoudsmoment beschikbaar zijn.

---
id: windows-protection-history-afhandeling
title: Windows-beveiligingsgeschiedenis voor een blokkade lezen
category: windows
subcategory: Beveiliging
description: Lees de details van een Defender- of SmartScreen-actie voordat je een bestand herstelt of toestaat.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows-beveiliging, Microsoft Defender]
tags: [beveiligingsgeschiedenis, defender, blokkade]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Protection History in the Windows Security App | https://support.microsoft.com/en-us/windows/security/windows-security/protection-history-in-the-windows-security-app | official | 2026-12-01
---
## Wanneer gebruik je dit

Beveiligingsgeschiedenis toont recente acties en meldingen van Windows-beveiliging. Gebruik het om te begrijpen waarom een bestand is geblokkeerd of waarom een herstelactie onvolledig bleef.

## Stappen

1. Open Windows-beveiliging > Virus- en bedreigingsbeveiliging > Beveiligingsgeschiedenis.
2. Open het relevante item en controleer detectienaam, bestandspad, tijdstip en ondernomen actie.
3. Vergelijk met de verwachte download of app; vraag bij twijfel de beheerder om beoordeling.
4. Herstel of sta een bestand alleen toe wanneer de bron, handtekening en zakelijke noodzaak zijn gecontroleerd.

## Controle

Controleer na een goedgekeurde actie of de melding verdwijnt en voer een nieuwe scan uit als beveiligingsgeschiedenis dat aanbeveelt. Noteer het resultaat voor support.

> [!WAARSCHUWING] Toestaan kan een bedreiging opnieuw beschikbaar maken; gebruik deze keuze niet om waarschuwingen te verbergen.

---
id: windows-11-geschiktheid-checken
title: Windows 11-geschiktheid met PC Health Check beoordelen
category: windows
subcategory: Apparaatbeheer
description: Controleer de compatibiliteitsmelding en laat firmware- of hardwarewijzigingen door beheer beoordelen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PC Health Check]
tags: [windows 11, compatibiliteit, pc health check]
related: []
status: practice
errorcodes: []
source: Microsoft Support - How to use the PC Health Check app | https://support.microsoft.com/en-gb/windows/experience/compatibility/how-to-use-the-pc-health-check-app | official | 2026-12-01
---
## Wanneer gebruik je dit

PC Health Check kan informatie geven over geschiktheid voor Windows 11 en over enkele apparaatkenmerken. Gebruik de uitkomst als eerste inventarisatie; een melding kan naar firmware, TPM of een andere systeemvereiste verwijzen.

## Stappen

1. Installeer of open PC Health Check via de officiële Microsoft-downloadpagina.
2. Voer de compatibiliteitscontrole uit en lees de specifieke reden voor een eventuele blokkade.
3. Noteer model, BIOS/UEFI-versie en TPM/Secure Boot-status voordat je wijzigingen plant.
4. Laat een werkapparaat door endpointbeheer beoordelen; hardware- en firmwarewijzigingen kunnen gevolgen hebben voor encryptie en opstarten.

## Controle

Bewaar de rapportdatum en controleer na een goedgekeurde update opnieuw. Een compatibiliteitsresultaat vervangt geen applicatie- en driverinventarisatie.

> [!LET OP] Omzeil vereisten niet met onofficiële scripts of aangepaste installatiemedia op beheerde apparaten.

---
id: windows-display-tekst-scaling
title: Tekstgrootte en schermschaal afzonderlijk aanpassen
category: windows
subcategory: Toegankelijkheid
description: Kies tekstgrootte of schaal afhankelijk van wat op het scherm te klein wordt weergegeven.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Toegankelijkheid]
tags: [tekstgrootte, schaal, display]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Change the size of text in Windows | https://support.microsoft.com/en-us/windows/experience/change-the-size-of-text-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik Tekstgrootte als vooral labels en tekst moeilijk leesbaar zijn. Gebruik Schaal als ook knoppen, pictogrammen en apps groter moeten worden. De twee instellingen hebben verschillende effecten.

## Stappen

1. Open Instellingen > Toegankelijkheid > Tekstgrootte en pas de voorbeeldschuifregelaar aan.
2. Kies Toepassen en controleer menu's en veelgebruikte apps.
3. Voor alles op het scherm open je Instellingen > Systeem > Beeldscherm > Schaal en kies je een aanbevolen waarde.
4. Test op elk aangesloten scherm afzonderlijk als gebruikers verschillende monitoren hebben.

## Controle

Controleer of vensters nog passen en of apps scherp worden weergegeven. Meld je zo nodig af en weer aan voor toepassingen die de nieuwe schaal nog niet overnemen.

> [!LET OP] Een aangepaste resolutie kan tekst onscherp maken; wijzig resolutie niet als eerste schaaloplossing.

---
id: windows-nachtlicht-kleur-instellen
title: Nachtlamp en kleurweergave op Windows aanpassen
category: windows
subcategory: Beeldscherm
description: Stel Nachtlamp in en controleer of kleurkritische toepassingen een neutrale weergave nodig hebben.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Beeldscherm]
tags: [nachtlamp, kleur, scherm]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Change display brightness and color in Windows | https://support.microsoft.com/en-us/windows/hardware/display-graphics/change-display-brightness-and-color-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Nachtlamp geeft het scherm op geplande momenten een warmere kleur. Dit is een persoonlijke weergave-instelling, geen kalibratie en geen oplossing voor een defecte monitor.

## Stappen

1. Open Instellingen > Systeem > Beeldscherm > Nachtlamp.
2. Schakel de functie tijdelijk in en stel de sterkte in op een comfortabel niveau.
3. Stel desgewenst een schema in en controleer tijdzone en zonsonderganginstelling.
4. Als de schakelaar grijs is, controleer dan eerst de beeldschermdriver en eventuele dock- of adaptersoftware.

## Controle

Vergelijk de kleurweergave met Nachtlamp aan en uit. Schakel de tint uit tijdens kleurkritisch werk en leg de gewenste instelling voor gebruikers met gedeelde apparaten vast.

> [!LET OP] Nachtlamp beïnvloedt wat je op het scherm ziet; gebruik de instelling niet om kleurafwijkingen te diagnosticeren.

---
id: windows-dynamic-lock-configureren
title: Dynamic Lock instellen en de beperkingen begrijpen
category: windows
subcategory: Beveiliging
description: Koppel een Bluetooth-telefoon voor automatisch vergrendelen bij afwezigheid en behoud handmatige vergrendeling.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Bluetooth]
tags: [dynamic lock, vergrendeling, bluetooth]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Sign-In Options in Windows | https://support.microsoft.com/en-us/accounts-billing/security/sign-in-options-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Dynamic Lock kan een pc automatisch vergrendelen wanneer een gekoppelde telefoon buiten Bluetooth-bereik raakt. Het is een extra hulpmiddel en detecteert afwezigheid niet altijd onmiddellijk.

## Stappen

1. Koppel de telefoon via Instellingen > Bluetooth en apparaten > Apparaten.
2. Open Instellingen > Accounts > Aanmeldingsopties en zoek Dynamic Lock.
3. Schakel de optie in en controleer of Windows de gekoppelde telefoon toont.
4. Test met een niet-kritieke sessie door de telefoon mee te nemen en te wachten tot de pc vergrendelt.

## Controle

Controleer dat het scherm daadwerkelijk naar het aanmeldscherm gaat. Vergrendel vertrouwelijke werkplekken altijd handmatig wanneer je wegloopt.

> [!LET OP] Bluetooth kan uitvallen of vertraagd reageren; beschouw Dynamic Lock niet als gegarandeerde beveiliging.

---
id: windows-touchpad-gebaren-instellen
title: Touchpadgebaren herkennen en aanpassen
category: windows
subcategory: Invoer
description: Controleer of een gebaar door een Precision Touchpad wordt ondersteund en pas het gericht aan.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Touchpad]
tags: [touchpad, gebaren, precision touchpad]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Touch gestures for Windows | https://support.microsoft.com/en-gb/windows/hardware/input-devices/touch-gestures-for-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik deze instellingen wanneer tikken, scrollen of een meer-vingergebaar onverwacht werkt. Beschikbare opties hangen af van touchpadhardware en driver; niet elk apparaat ondersteunt alle gebaren.

## Stappen

1. Open Instellingen > Bluetooth en apparaten > Touchpad.
2. Bekijk eerst de aan/uitstatus en scrollrichting; test daarna één gebaar tegelijk.
3. Klap de secties voor drie-vinger- en vier-vingerbewegingen open en kies de gewenste actie.
4. Als de instellingen ontbreken, controleer Apparaatbeheer en de driverpagina van de fabrikant.

## Controle

Test dezelfde handbeweging meerdere keren in een onbelangrijke toepassing. Noteer apparaattype en driverdatum bij een fout die na een update begon.

> [!LET OP] Installeer geen generieke touchpaddriver als de fabrikant een specifiek pakket voorschrijft.

---
id: windows-achtergrondrechten-apps
title: Achtergrondrechten van Windows-apps afwegen
category: windows
subcategory: Privacy
description: Beperk achtergrondactiviteit zonder synchronisatie, meldingen of zakelijke functies onbedoeld te stoppen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, privacy]
tags: [achtergrondapps, privacy, batterij]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Windows background apps and your privacy | https://support.microsoft.com/en-us/windows/privacy/windows-background-apps-and-your-privacy | official | 2026-12-01
---
## Wanneer gebruik je dit

Sommige Store-apps mogen op de achtergrond synchroniseren of meldingen tonen. Beperk dit wanneer batterij- of netwerkgebruik hoog is, maar beoordeel eerst welke functie gebruikers nodig hebben.

## Stappen

1. Open Instellingen > Apps > Geïnstalleerde apps en kies de app.
2. Open Geavanceerde opties en bekijk de instelling voor achtergrondmachtigingen als die beschikbaar is.
3. Kies een beperking voor apps waarvan meldingen en synchronisatie niet nodig zijn.
4. Test daarna of verwachte meldingen en gegevensupdates nog binnenkomen.

## Controle

Vergelijk batterij- of dataverbruik voor en na de wijziging. Desktopprogramma's kunnen eigen achtergrondinstellingen hebben en worden niet altijd door deze Windows-schakelaar beheerd.

> [!LET OP] Zet bedrijfsapps niet op uit zonder eigenaar of beheerder te raadplegen.

---
id: windows-appmeldingen-fijnregelen
title: Meldingen per app en op het vergrendelscherm beheren
category: windows
subcategory: Privacy
description: Beperk storende meldingen en voorkom dat gevoelige tekst zichtbaar is op het vergrendelscherm.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Meldingen]
tags: [meldingen, privacy, vergrendelscherm]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Notifications and Do Not Disturb in Windows | https://support.microsoft.com/en-us/windows/experience/notifications-and-do-not-disturb-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Pas meldingen aan als een app te veel onderbreekt of gevoelige informatie op het vergrendelscherm toont. Do Not Disturb en meldingen per app zijn aparte instellingen.

## Stappen

1. Open Instellingen > Systeem > Meldingen.
2. Selecteer een app om banners, geluid en weergave in het meldingencentrum te beheren.
3. Schakel inhoud op het vergrendelscherm uit voor apps die vertrouwelijke gegevens kunnen tonen.
4. Stel Do Not Disturb alleen in op tijden of situaties waarin uitgestelde meldingen acceptabel zijn.

## Controle

Test met één app en controleer zowel banners als meldingencentrum. Controleer na een wijziging of urgente beveiligingsmeldingen nog bij de juiste gebruiker aankomen.

> [!LET OP] Beheerde pc's kunnen centrale meldingsinstellingen afdwingen; wijzig die niet buiten beleid om.

---
id: windows-locatie-appmachtiging
title: Locatietoegang van Windows-apps controleren
category: windows
subcategory: Privacy
description: Controleer welke Store-apps toegang tot locatie hebben en houd rekening met desktopprogramma's.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, privacy]
tags: [locatie, appmachtiging, privacy]
related: []
status: practice
errorcodes: []
source: Microsoft Support - App permissions | https://support.microsoft.com/en-gb/windows/apps/app-permissions | official | 2026-12-01
---
## Wanneer gebruik je dit

Locatietoegang kan nodig zijn voor kaarten, tijdzonefuncties of apparaatdiensten. Beoordeel per app of die functie nodig is en beperk toegang als de zakelijke of persoonlijke taak dat toelaat.

## Stappen

1. Open Instellingen > Privacy en beveiliging > Locatie.
2. Controleer de algemene locatietoegang en de machtigingen per vermelde app.
3. Schakel toegang uit voor apps die geen locatie nodig hebben en test de relevante functie.
4. Houd er rekening mee dat desktopapps niet altijd in dezelfde lijst staan en soms eigen privacyinstellingen gebruiken.

## Controle

Controleer dat kaarten, tijdzone of andere goedgekeurde locatieafhankelijke functies nog werken. Leg een organisatiebeleid of grijze instelling vast voor beheer.

> [!LET OP] Een app kan toegang tot meerdere gegevensbronnen hebben; locatie uitschakelen maakt de app niet automatisch privacyveilig.

---
id: windows-mobile-hotspot-delen
title: Windows als mobiele hotspot gebruiken en beveiligen
category: windows
subcategory: Netwerk op de client
description: Deel een verbinding met een sterk wachtwoord en controleer bronverbinding en dataverbruik.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Wi-Fi]
tags: [mobiele hotspot, delen, netwerk]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Use your Windows device as a mobile hotspot | https://support.microsoft.com/en-us/windows/experience/connectivity-networking/use-your-windows-device-as-a-mobile-hotspot | official | 2026-12-01
---
## Wanneer gebruik je dit

Een Windows-hotspot deelt de internetverbinding van de pc met andere apparaten. Dit is nuttig als er geen apart toegangspunt is, maar kan mobiele data verbruiken en extra netwerktoegang openen.

## Stappen

1. Open Instellingen > Netwerk en internet > Mobiele hotspot.
2. Kies welke verbinding wordt gedeeld en of dit via Wi-Fi of Bluetooth gebeurt.
3. Stel een unieke sterke netwerknaam en wachtwoord in; deel het wachtwoord alleen met bedoelde apparaten.
4. Schakel de hotspot in en controleer de lijst met verbonden apparaten.

## Controle

Test vanaf één vertrouwd apparaat en controleer dat internet werkt. Schakel de hotspot uit zodra delen niet meer nodig is en bekijk dataverbruik bij mobiele verbinding.

> [!WAARSCHUWING] Deel geen bedrijfsnetwerk via een hotspot zonder toestemming van netwerkbeheer.

---
id: windows-metered-connection-data
title: Een verbinding als datalimietverbinding markeren
category: windows
subcategory: Netwerk op de client
description: Beperk achtergrondverkeer op een netwerk met een datalimiet en controleer het effect op updates.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, netwerk]
tags: [metered connection, datalimiet, wifi]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Metered connections in Windows | https://support.microsoft.com/en-us/windows/experience/connectivity-networking/metered-connections-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Markeer een Wi-Fi- of Ethernetverbinding als datalimietverbinding wanneer de internetprovider kosten of een limiet per verbruik rekent. Windows en apps kunnen daardoor achtergrondverkeer beperken.

## Stappen

1. Open Instellingen > Netwerk en internet en kies Wi-Fi of Ethernet.
2. Selecteer de actieve verbinding en schakel Datalimietverbinding in.
3. Controleer Windows Update en Store-apps afzonderlijk; sommige downloads kunnen worden uitgesteld.
4. Als de instelling grijs is, controleer of organisatiebeleid of een datalimiet dit beheert.

## Controle

Bekijk na gebruik de datastatistiek en schakel de instelling uit als de verbinding niet meer beperkt is. Plan noodzakelijke updates zodra een geschikte verbinding beschikbaar is.

> [!LET OP] Updates kunnen later binnenkomen; houd beveiligingsupdates niet langdurig tegen door deze instelling te vergeten.

---
id: windows-netwerk-reset-laatste-stap
title: Windows-netwerkreset als laatste diagnoseoptie
category: windows
subcategory: Netwerk op de client
description: Bepaal of een netwerkreset verantwoord is en leg VPN- en adapterinstellingen vooraf vast.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, TCP/IP, VPN]
tags: [netwerkreset, wifi, vpn]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Fix Wi-Fi connection issues in Windows | https://support.microsoft.com/en-gb/windows/experience/connectivity-networking/fix-wi-fi-connection-issues-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Een netwerkreset zet netwerkadapters terug naar standaardinstellingen. Gebruik dit pas nadat kabel, Wi-Fi, gateway en DNS zijn gecontroleerd en een normale herstart het probleem niet oplost.

## Stappen

1. Noteer VPN-client, virtuele switches, statische IP/DNS-instellingen en bekende Wi-Fi-profielen.
2. Open Instellingen > Netwerk en internet > Geavanceerde netwerkinstellingen > Netwerkreset.
3. Lees de bevestiging en start de reset alleen als je lokale toegang tot de pc hebt.
4. Herinstalleer of configureer daarna VPN- en virtualisatiesoftware volgens de organisatieprocedure.

## Controle

Na de herstart controleer je IP-configuratie, netwerkprofiel, internet, VPN en toegang tot interne bronnen. Vergelijk afwijkingen met de notities van vóór de reset.

> [!WAARSCHUWING] Een reset kan netwerksoftware verwijderen en bekende verbindingen op een openbaar profiel zetten.

---
id: windows-rdp-nla-verbinding
title: RDP-verbindingsfout met NLA veilig onderzoeken
category: windows
subcategory: Externe toegang
description: Controleer bereikbaarheid, accountrechten en clientondersteuning zonder NLA standaard uit te schakelen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, RDP, NLA]
tags: [remote desktop, nla, verbinding]
related: []
status: practice
errorcodes: []
source: Microsoft Learn - Remote Desktop clients FAQ | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/remotepc/remote-pc-connections-faq | official | 2026-12-01
---
## Wanneer gebruik je dit

Bij een RDP-fout controleer je eerst netwerk, doelnaam en accounttoegang. Network Level Authentication laat authenticatie voorafgaan aan het opzetten van een sessie en hoort meestal ingeschakeld te blijven.

## Stappen

1. Bevestig dat de doel-pc aan staat, wakker is en bereikbaar is via het goedgekeurde netwerk of VPN.
2. Controleer of de accountnaam geldig is en de gebruiker op de doel-pc Remote Desktop-toegang heeft.
3. Vergelijk clientversie en foutmoment; test de pc-naam alleen via een goedgekeurde interne route.
4. Laat beheer firewall, NLA en gebruikersrechten controleren als netwerk en account kloppen.

## Controle

Test na een beheerwijziging met dezelfde account en client. Noteer of alleen één gebruiker, netwerk of apparaat wordt geraakt.

> [!WAARSCHUWING] NLA uitschakelen verlaagt de beveiliging van RDP en is geen algemene herstelstap.

---
id: windows-firewall-apptoegang-beoordelen
title: Een app via Windows Firewall toestaan met minimale toegang
category: windows
subcategory: Beveiliging
description: Beoordeel een specifieke firewalluitzondering en verwijder die na een tijdelijke test.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows Firewall]
tags: [firewall, appregel, netwerkbeveiliging]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Risks of Allowing Apps Through Windows Firewall | https://support.microsoft.com/en-gb/windows/security/firewall/risks-of-allowing-apps-through-windows-firewall?nochrome=true | official | 2026-12-01
---
## Wanneer gebruik je dit

Een app die door de firewall wordt geblokkeerd kan soms een gerichte uitzondering nodig hebben. Verifieer eerst dat de app en uitgever vertrouwd zijn en dat netwerkbeheer de wijziging toestaat.

## Stappen

1. Open Windows-beveiliging > Firewall- en netwerkbeveiliging > Een app toestaan via firewall.
2. Controleer de appnaam, het bestandspad en voor welk netwerkprofiel toegang nodig is.
3. Beperk de uitzondering tot de relevante app en het passende profiel; gebruik geen brede poortopening als een app-uitzondering volstaat.
4. Noteer wie de wijziging heeft aangevraagd en verwijder een tijdelijke uitzondering na de test.

## Controle

Test alleen de bedoelde functie en controleer dat firewallbescherming actief blijft. Bij beheerde pc's kan beleid de wijziging terugzetten of de instelling blokkeren.

> [!WAARSCHUWING] Een firewalluitzondering vergroot het aanvalsoppervlak; sta geen onbekende apps toe.

---
id: windows-hello-face-setup
title: Windows Hello-gezichtsherkenning instellen en testen
category: windows
subcategory: Aanmelden
description: Controleer cameraondersteuning en houd PIN of andere herstelmethode beschikbaar.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows Hello, Windows]
tags: [windows hello, gezichtsherkenning, camera]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Configure Windows Hello | https://support.microsoft.com/en-gb/windows/security/configure-windows-hello | official | 2026-12-01
---
## Wanneer gebruik je dit

Gezichtsherkenning via Windows Hello vereist een compatibele infraroodcamera. Een gewone webcam kan voldoende zijn voor beeld, maar ondersteunt niet automatisch Hello-gezichtsaanmelding.

## Stappen

1. Open Instellingen > Accounts > Aanmeldingsopties.
2. Controleer of Gezichtsherkenning beschikbaar is en kies Instellen.
3. Volg de registratie op een goed verlichte plek en kijk recht naar de camera.
4. Houd PIN of een andere goedgekeurde aanmeldmethode beschikbaar als herkenning faalt.

## Controle

Vergrendel de pc en test opnieuw; controleer dat de juiste gebruiker wordt herkend en dat de camera niet door privacybeleid is uitgeschakeld. Bij problemen reinig je de lens en controleer je updates van de fabrikant.

> [!LET OP] Verwijder niet de enige werkende aanmeldmethode voordat een alternatief is getest.

---
id: windows-store-app-updates-beheren
title: Microsoft Store-appupdates controleren en plannen
category: windows
subcategory: Apps
description: Controleer appupdates en organisatiebeleid als een Store-app achterloopt.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Microsoft Store, Windows]
tags: [microsoft store, app updates, apps]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Get updates for apps and games in Microsoft Store | https://support.microsoft.com/en-us/accounts-billing/get-updates-for-apps-and-games-in-microsoft-store | official | 2026-12-01
---
## Wanneer gebruik je dit

Store-apps kunnen automatisch worden bijgewerkt, maar updates kunnen gepauzeerd zijn of door organisatiebeleid worden beheerd. Gebruik dit wanneer één Store-app verouderd lijkt of een update ontbreekt.

## Stappen

1. Open Microsoft Store en ga naar Bibliotheek.
2. Kies Updates ophalen en controleer of de gewenste app in de wachtrij verschijnt.
3. Controleer Store-instellingen op automatische updates of een tijdelijke pauze.
4. Als bediening ontbreekt of grijs is op een werkapparaat, vraag de beheerder welk updatebeleid geldt.

## Controle

Open de app na de update en controleer versie en probleem. Apps die door de uitgever zelf worden bijgewerkt, volgen mogelijk een andere route dan de Store.

> [!LET OP] Een gepauzeerde update blijft beveiligings- en compatibiliteitsachterstand veroorzaken; plan hervatting.

---
id: windows-store-app-foutonderzoek
title: Problemen met een app uit Microsoft Store onderzoeken
category: windows
subcategory: Apps
description: Werk van eenvoudige controles naar app-herstel zonder opgeslagen appgegevens direct te wissen.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Microsoft Store, Windows]
tags: [microsoft store, app, troubleshooting]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Fix problems with apps from Microsoft Store | https://support.microsoft.com/en-gb/accounts-billing/fix-problems-with-apps-from-microsoft-store | official | 2026-12-01
---
## Wanneer gebruik je dit

Gebruik deze volgorde wanneer een Store-app niet start, sluit of geen inhoud bijwerkt. Bepaal eerst of het probleem in één app zit of ook in andere Store-apps.

## Stappen

1. Sluit de app volledig en open haar opnieuw; noteer eventuele melding.
2. Controleer Windows Update en de Microsoft Store-bibliotheek op beschikbare updates.
3. Controleer of de app geschikt is voor de Windows-versie en of de gebruiker met de juiste account is aangemeld.
4. Gebruik Herstellen in Instellingen alleen als de optie beschikbaar is; reset of verwijder gegevens pas na back-up en app-eigenaarcontrole.

## Controle

Test dezelfde taak na herstel en vergelijk met een tweede gebruikersaccount wanneer dat volgens beleid kan. Escaleer app-specifieke fouten met versie, tijdstip en reproduceerstappen.

> [!LET OP] Resetten of verwijderen kan lokale appgegevens wissen.

---
id: windows-power-mode-per-situatie
title: Windows-energiemodus per gebruikssituatie kiezen
category: windows
subcategory: Energiebeheer
description: Kies een passende energiemodus en controleer de gevolgen voor batterijduur en warmte.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Energiebeheer]
tags: [power mode, batterij, prestaties]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Change the power mode for your Windows PC | https://support.microsoft.com/en-gb/windows/experience/change-the-power-mode-for-your-windows-pc | official | 2026-12-01
---
## Wanneer gebruik je dit

De energiemodus bepaalt de balans tussen prestaties en stroomverbruik. Kies een instelling bij een concrete taak, bijvoorbeeld lange batterijduur onderweg of tijdelijk intensief werk aan netstroom.

## Stappen

1. Open Instellingen > Systeem > Energie en batterij.
2. Bekijk de beschikbare energiemodi voor aangesloten voeding en batterij afzonderlijk.
3. Kies Efficiëntie voor langere batterijduur, Gebalanceerd voor dagelijks gebruik of Beste prestaties wanneer de taak dat vraagt.
4. Als je de keuze niet kunt wijzigen, controleer of een aangepast energieplan of organisatiebeleid de instelling beheert.

## Controle

Vergelijk temperatuur, ventilatorgeluid, prestaties en batterijduur in dezelfde werklast. Zet Beste prestaties na de test terug als de extra belasting niet nodig blijft.

> [!LET OP] Beste prestaties kan batterij sneller verbruiken en het apparaat warmer laten worden.

---
id: windows-geheugendiagnose-inplannen
title: Windows Memory Diagnostic plannen na terugkerende crashes
category: windows
subcategory: Diagnose
description: Plan een geheugentest op een geschikt moment en lees de uitslag na de herstart.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, geheugen]
tags: [memory diagnostic, ram, crashes]
related: []
status: practice
errorcodes: []
source: Microsoft Support - How to fix Error 0xA IRQL not less or equal | https://support.microsoft.com/en-us/windows/experience/performance-optimization/how-to-fix-error-0xa-irql-not-less-or-equal | official | 2026-12-01
---
## Wanneer gebruik je dit

De geheugendiagnosetool kan helpen bij willekeurige crashes of vermoedelijke RAM-problemen. Een geslaagde test sluit alle hardwarefouten niet uit en vervangt geen fabrikantdiagnose.

## Stappen

1. Sla werk op; de test vereist een herstart en duurt enige tijd.
2. Zoek in Start naar Windows Memory Diagnostic en kies de optie om nu opnieuw op te starten en te controleren.
3. Laat de test afronden zonder de pc uit te schakelen.
4. Na aanmelden controleer je de melding; ontbreekt die, zoek in Logboeken naar MemoryDiagnostics-Results.

## Controle

Noteer of er fouten zijn gemeld en wanneer de test draaide. Bij een fout herhaal je de test alleen volgens de hardwareprocedure en escaleer je met apparaatgegevens.

> [!LET OP] Plan de herstart buiten gebruikstijd; de test onderbreekt alle actieve sessies.

---
id: windows-backup-status-controleren
title: Windows Backup-status en dekking controleren
category: windows
subcategory: Back-up en herstel
description: Controleer welke instellingen en gebruikersmappen Windows Backup synchroniseert en wat buiten de dekking valt.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows Backup, OneDrive]
tags: [windows backup, synchronisatie, instellingen]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Back up and restore with Windows Backup | https://support.microsoft.com/en-gb/windows/experience/backup-recovery/back-up-and-restore-with-windows-backup | official | 2026-12-01
---
## Wanneer gebruik je dit

Windows Backup kan geselecteerde gebruikersmappen, instellingen en app-overzichten koppelen aan een Microsoft-account. Controleer de dekking vóór apparaatvervanging; dit is niet automatisch een volledige imageback-up.

## Stappen

1. Open Instellingen > Accounts > Windows-back-up.
2. Bekijk OneDrive-mapback-up en instellingen afzonderlijk en noteer welke schakelaars aan staan.
3. Controleer account, cloudopslagruimte en de laatst gemelde synchronisatiestatus.
4. Open OneDrive op het web om te bevestigen dat belangrijke bestanden daadwerkelijk beschikbaar zijn.

## Controle

Test op een tweede of vervangend apparaat welke instellingen en mappen worden hersteld. Houd een aparte goedgekeurde back-up aan voor bestanden en applicatiegegevens die niet in Windows Backup vallen.

> [!LET OP] Instellingen synchroniseren is geen bewijs dat alle lokale bestanden zijn geback-upt.

---
id: windows-usb-veilig-verwijderen
title: USB-opslag veilig verwijderen vóór loskoppelen
category: windows
subcategory: Opslag
description: Wacht tot schrijfacties klaar zijn en gebruik Windows veilig verwijderen voor externe opslag.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, USB]
tags: [usb, veilig verwijderen, externe schijf]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Safely remove hardware in Windows | https://support.microsoft.com/en-us/windows/hardware/safely-remove-hardware-in-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Verwijder een USB-schijf veilig wanneer er kopieer-, back-up- of synchronisatiewerk kan lopen. De verwijdermelding bevestigt dat Windows de uitwerphandeling heeft afgerond.

## Stappen

1. Sluit bestanden en vensters die de schijf gebruiken en wacht tot kopieeracties klaar zijn.
2. Open het pictogram Hardware veilig verwijderen in het systeemvak; toon verborgen pictogrammen als nodig.
3. Kies Uitwerpen voor het juiste apparaat.
4. Trek de kabel pas los wanneer Windows meldt dat de hardware veilig verwijderd kan worden.

## Controle

Als uitwerpen meldt dat het apparaat in gebruik is, sluit dan Verkenner, synchronisatie- en back-upapps en probeer opnieuw. Controleer dat je de juiste schijf selecteert.

> [!WAARSCHUWING] Loskoppelen tijdens schrijven kan bestanden of het bestandssysteem beschadigen.

---
id: windows-downloads-mark-of-web-controleren
title: Beveiligingswaarschuwing bij gedownloade bestanden beoordelen
category: windows
subcategory: Beveiliging
description: Controleer herkomst en blokkering van een gedownload bestand voordat je deblokkeren overweegt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Attachment Manager]
tags: [downloads, mark of the web, bestandbeveiliging]
related: []
status: practice
errorcodes: []
source: Microsoft Support - Information about the Attachment Manager in Microsoft Windows | https://support.microsoft.com/en-us/windows/security/information-about-the-attachment-manager-in-microsoft-windows | official | 2026-12-01
---
## Wanneer gebruik je dit

Windows kan informatie over de herkomst van downloads bewaren en bij openen een waarschuwing tonen. Dit helpt bestanden uit internet- of e-mailbronnen als risicovol te behandelen.

## Stappen

1. Controleer in Verkenner bestandseigenschappen, herkomst, bestandstype en verwachte leverancier.
2. Scan het bestand met Microsoft Defender en vergelijk de digitale uitgever waar beschikbaar.
3. Vraag bij een zakelijke pc of beleid downloads blokkeert voordat je uitzonderingen maakt.
4. Deblokkeer alleen een bestand waarvan de bron is bevestigd en waarvoor openen noodzakelijk is; gebruik geen algemene uitschakeling van waarschuwingen.

## Controle

Open het bestand pas na deze controles en meld afwijkende uitgever, onverwachte bestandsextensie of herhaalde waarschuwingen aan IT.

> [!WAARSCHUWING] Een bestand deblokkeren heft een beschermingsbarrière op en kan onveilige inhoud uitvoerbaar maken.


