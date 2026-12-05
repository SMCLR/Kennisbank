---
id: windows-camera-app-toegang
title: "Windows-camera werkt niet in één app: toegang controleren"
category: servicedesk
subcategory: Windows en randapparatuur
description: "Controleer camera-toegang en onderscheid een privacyinstelling van een defecte camera of applicatie."
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tags: [camera, privacy, app-toegang, Windows]
related: []
status: official
source: Windows privacy-instellingen voor apps | https://support.microsoft.com/en-us/windows/privacy/windows-privacy-settings-that-apps-use | official | 2026-12-01
---
## Diagnose

Werkt de camera in een andere toepassing, maar niet in één app? Dan ligt het eerder aan app-toegang of de toepassing dan aan de camera zelf. Controleer eerst of de lensafsluiting open is en of Windows de camera ziet. Vergelijk daarna de betrokken app met een tweede camera-app.

## Aanpak

1. Open in Windows 11 **Instellingen > Privacy en beveiliging > Camera**; in Windows 10 staat dit onder **Privacy > Camera**.
2. Controleer apparaat- en app-toegang. Schakel alleen de betreffende app in als die toegang nodig heeft.
3. Desktop-apps verschijnen mogelijk niet afzonderlijk in de lijst. Controleer in dat geval de eigen privacyinstelling van de app.
4. Sluit de app volledig en open die opnieuw; test vervolgens opnieuw.

> [!LET OP] Zet toegang niet organisatiebreed aan zonder noodzaak. Beheerd beleid kan wijzigingen blokkeren.

Klaar als de bedoelde app beeld toont en andere apps hun bestaande toegangsbeleid behouden.
---
id: windows-microfoon-app-toegang
title: "Windows-microfoon niet beschikbaar voor een app"
category: servicedesk
subcategory: Windows en randapparatuur
description: "Isoleer microfoonproblemen tussen demping, Windows-invoer, privacyrechten en de app."
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tags: [microfoon, privacy, audio, Windows]
related: []
status: official
source: Microfoonproblemen oplossen | https://support.microsoft.com/en-us/windows/hardware/drivers/fix-microphone-problems | official | 2026-12-01
---
## Diagnose

Vraag eerst of het probleem in alle apps voorkomt of alleen in één vergadering of toepassing. Controleer de fysieke mute-knop, aansluiting en of Windows de juiste microfoon als invoer gebruikt. Een Bluetooth-headset moet verbonden zijn; alleen gekoppeld zijn is niet altijd voldoende.

## Aanpak

1. Open **Instellingen > Systeem > Geluid** en kies de bedoelde microfoon onder **Invoer**.
2. Gebruik de ingebouwde microfoontest. Geen niveau? Test de headset op een ander apparaat of controleer de aansluiting.
3. Open **Privacy en beveiliging > Microfoon** en controleer apparaat- en app-toegang. Desktop-apps kunnen een aparte instelling hebben.
4. Test eerst een eenvoudige opname en daarna de probleemapp. Noteer of één of beide falen.

> [!WAARSCHUWING] Verwijder geen audioapparaatstuurprogramma voordat beheerder of leverancier dat adviseert; dit kan de geluidsinvoer tijdelijk uitschakelen.

Escaleer met apparaatmodel, app, testresultaat en recente wijziging als Windows de microfoon niet detecteert.
---
id: windows-stille-meldingen
title: "Windows-meldingen blijven stil"
category: servicedesk
subcategory: Windows en meldingen
description: "Zoek uit of een app geen melding verstuurt of Windows meldingen dempt met Niet storen."
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tags: [meldingen, niet-storen, focus, Windows]
related: []
status: official
source: Meldingen en Niet storen in Windows | https://support.microsoft.com/en-us/windows/experience/notifications-and-do-not-disturb-in-windows | official | 2026-12-01
---
## Diagnose

Maak onderscheid tussen geen melding in het meldingencentrum en geen pop-upbanner. Een banner kan ontbreken terwijl de melding wel is opgeslagen. Controleer ook of het probleem op bepaalde tijden, bij volledig scherm of tijdens het dupliceren van een scherm optreedt.

## Aanpak

1. Open **Instellingen > Systeem > Meldingen** en controleer of meldingen globaal zijn ingeschakeld.
2. Selecteer de betrokken app en controleer toestemming, banners en geluid.
3. Controleer **Niet storen** in het meldingencentrum en de voorwaarden waaronder dit automatisch wordt ingeschakeld.
4. Stuur een nieuwe testmelding vanuit de app; oude meldingen bewijzen niet dat de huidige instelling werkt.

Wanneer meldingen wel in het meldingencentrum staan, maar niet als banner verschijnen, richt de oplossing op app- of bannerinstellingen. Houd rekening met beheerd beleid; laat een geblokkeerde instelling door de beheerder beoordelen.

Klaar als de gewenste melding aankomt zonder onbedoeld alle meldingen of prioriteitsinstellingen te wijzigen.
---
id: windows-bluetooth-headset-geen-geluid
title: "Bluetooth-headset verbonden maar zonder geluid"
category: servicedesk
subcategory: Windows en randapparatuur
description: "Controleer of Windows geluid naar de verbonden Bluetooth-headset stuurt en test de verbinding systematisch."
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tags: [bluetooth, headset, geluid, Windows]
related: []
status: official
source: Bluetooth verbonden maar geen geluid oplossen | https://support.microsoft.com/en-us/windows/hardware/bluetooth/fix-bluetooth-connected-but-no-sound-issue-on-windows | official | 2026-12-01
---
## Diagnose

Een headset kan als gekoppeld of verbonden verschijnen zonder dat Windows hem als uitvoerapparaat gebruikt. Test eerst geluid via een andere uitvoerbron. Zo bepaal je of het probleem bij de headsetroute of bij Windows-audio in het algemeen ligt.

## Aanpak

1. Open **Instellingen > Systeem > Geluid** en kies de headset bij **Uitvoer**.
2. Controleer het volume van Windows, de app en de headset zelf; zet hardwarematige demping uit.
3. Test een lokaal geluid en daarna de communicatie-app. Verschilt het resultaat, vergelijk dan de uitvoerkeuze in die app.
4. Blijft de headset stil, verbreek de verbinding en koppel opnieuw volgens de Windows-instellingen. Noteer daarna of hij wel geluid geeft.

> [!LET OP] Verwijder of koppel zakelijke apparatuur alleen opnieuw als de gebruiker die opnieuw mag instellen. Start niet meteen met het verwijderen van stuurprogramma's.

Escaleer als de headset wel verschijnt maar niet als uitvoer werkt, met model, Windows-versie en testresultaat.
---
id: windows-hello-pin-herstellen
title: "Windows Hello-pincode opnieuw instellen"
category: servicedesk
subcategory: Windows-aanmelding
description: "Begeleid een gebruiker bij een niet-beschikbare Windows Hello-pincode zonder het accountbeveiligingsbeleid te omzeilen."
kind: procedure
platform: Windows 10/11
difficulty: beginner
tags: [Windows Hello, pincode, aanmelden, Windows]
related: []
status: official
source: Veelvoorkomende Windows Hello-problemen oplossen | https://support.microsoft.com/en-us/windows/security/windows-hello-common-issues-and-troubleshooting-tips | official | 2026-12-01
---
## Diagnose

Stel vast of alleen de pincode faalt of dat ook aanmelden met wachtwoord onmogelijk is. Noteer de exacte melding en of het apparaat na een update opnieuw om een pincode vraagt. De pincode hoort bij dit apparaat; behandel hem niet als het wachtwoord van het account.

## Aanpak

1. Kies op het aanmeldscherm **Ik ben mijn pincode vergeten** als die optie beschikbaar is en volg de verificatiestappen.
2. Is aanmelden nog mogelijk met wachtwoord of een andere ingestelde methode, open dan **Instellingen > Accounts > Aanmeldingsopties** en stel de pincode opnieuw in.
3. Bij een werkapparaat kan organisatiebeleid de opties beperken. Laat de servicedesk of endpointbeheerder controleren of het apparaat aan de voorwaarden voldoet.
4. Test de nieuwe pincode na afmelden, zonder de bestaande wachtwoordmethode te verwijderen.

> [!WAARSCHUWING] Vraag of noteer nooit de pincode of wachtwoord van de gebruiker. Verifieer identiteit volgens de organisatieprocedure.

Klaar als aanmelden met de nieuwe pincode lukt en een herstelroute beschikbaar blijft.
---
id: windows-hello-biometrie-herkennen
title: "Windows Hello-gezicht of vingerafdruk wordt niet herkend"
category: servicedesk
subcategory: Windows-aanmelding
description: "Diagnoseer herkenningsproblemen van Windows Hello voordat biometrische gegevens opnieuw worden geregistreerd."
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tags: [Windows Hello, gezichtsherkenning, vingerafdruk, aanmelden]
related: []
status: official
source: Veelvoorkomende Windows Hello-problemen oplossen | https://support.microsoft.com/en-us/windows/security/windows-hello-common-issues-and-troubleshooting-tips | official | 2026-12-01
---
## Diagnose

Controleer of aanmelden met pincode of wachtwoord wel werkt. Zo ja, dan is er waarschijnlijk een biometrisch herkenningsprobleem; zo nee, volg het algemene aanmeldproces. Controleer bij gezichtsherkenning de lens, verlichting en eventuele afdekking. Bij een vingerafdruk zijn een schone lezer en droge vinger belangrijk.

## Aanpak

1. Meld aan met een andere toegestane methode en test opnieuw.
2. Controleer of de camera of vingerafdruklezer in Windows wordt herkend.
3. Gebruik **Herkenning verbeteren** of registreer een extra vinger als deze opties beschikbaar zijn.
4. Vraag of de fout na een update of hardwarewijziging begon; noteer dit voor beheer.

> [!LET OP] Verwijder biometrische registraties niet als eerste stap; de gebruiker kan daardoor een werkende aanmeldmethode verliezen.

Escaleer als de sensor niet verschijnt of registratie door organisatiebeleid wordt geblokkeerd.
---
id: windows-store-app-startprobleem
title: "Microsoft Store-app start niet"
category: servicedesk
subcategory: Windows-apps
description: "Onderscheid een tijdelijke app-hapering van een update-, compatibiliteits- of installatieprobleem."
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tags: [Microsoft Store, apps, starten, Windows]
related: []
status: official
source: Problemen met apps uit Microsoft Store oplossen | https://support.microsoft.com/en-gb/accounts-billing/fix-problems-with-apps-from-microsoft-store | official | 2026-12-01
---
## Diagnose

Vraag of de app direct sluit, een fout toont of blijft laden. Test ook of andere Store-apps openen. Als slechts één app faalt, noteer de appnaam, versie en het moment waarop het probleem begon. Controleer eerst of de gebruiker met het verwachte account is aangemeld.

## Aanpak

1. Sluit de app volledig en open hem opnieuw.
2. Controleer of Windows en de app updates aanbieden.
3. Test dezelfde app na een gewone herstart van het apparaat.
4. Als alleen deze app faalt, controleer onder **Instellingen > Apps** of herstel beschikbaar is. Laat reset of herinstallatie pas volgen als de gebruiker weet dat lokale appgegevens zijn gesynchroniseerd of geback-upt.

> [!WAARSCHUWING] Reset of herinstallatie kan lokale voorkeuren of niet-gesynchroniseerde gegevens verwijderen.

Bij meerdere Store-apps tegelijk: noteer reikwijdte en escaleer als account-, Store- of apparaatbeleid mogelijk betrokken is.
---
id: windows-store-installatie-bijwerken
title: "Microsoft Store-app installeren of bijwerken mislukt"
category: servicedesk
subcategory: Windows-apps
description: "Controleer account, Store, Windows-update en compatibiliteit bij een mislukte app-installatie."
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tags: [Microsoft Store, installatie, update, Windows]
related: []
status: official
source: Problemen met apps uit Microsoft Store oplossen | https://support.microsoft.com/en-gb/accounts-billing/fix-problems-with-apps-from-microsoft-store | official | 2026-12-01
---
## Diagnose

Noteer of de download niet start, blijft wachten of tijdens de installatie stopt. Controleer of het probleem één app of alle Store-downloads betreft. Een zakelijke apparaatconfiguratie kan bepaalde apps, accounts of updates bewust blokkeren.

## Aanpak

1. Controleer internetverbinding en of de Store met het juiste account is aangemeld.
2. Open de Store-bibliotheek en controleer op beschikbare app-updates.
3. Controleer **Instellingen > Windows Update** op een lopende herstart of openstaande updates.
4. Controleer of de app compatibel is met de Windows-versie en of de organisatie installatie toestaat.
5. Test één keer opnieuw en leg de getoonde foutmelding letterlijk vast.

> [!LET OP] Omzeil bedrijfsbeleid niet door een installatiebestand van een willekeurige website te downloaden.

Als meerdere apps falen, escaleer met apparaat, accounttype, Store-versie en fouttekst; dat helpt een account- of serviceprobleem onderscheiden.
---
id: windows-app-reparatie-reset
title: "Windows-app herstellen of opnieuw instellen"
category: servicedesk
subcategory: Windows-apps
description: "Kies bij een app-fout tussen herstellen en resetten en voorkom onbedoeld verlies van lokale gegevens."
kind: procedure
platform: Windows 10/11
difficulty: beginner
tags: [Windows, app, herstellen, resetten]
related: []
status: official
source: Problemen oplossen die installatie of verwijdering blokkeren | https://support.microsoft.com/en-us/windows/deployment/install-upgrade/fix-problems-that-block-programs-from-being-installed-or-removed | official | 2026-12-01
---
## Wanneer gebruiken

Gebruik deze route alleen voor een app die zelf blijft falen nadat een herstart en updatecontrole zijn geprobeerd. De optie **Herstellen** probeert app-problemen te verhelpen zonder de volledige appconfiguratie te wissen; **Opnieuw instellen** zet de app terug naar de standaardstatus. Niet iedere desktop-app biedt beide opties.

## Aanpak

1. Noteer appnaam, foutmelding en of gegevens lokaal of in een account zijn opgeslagen.
2. Open **Instellingen > Apps > Geïnstalleerde apps**, kies de app en kijk of **Geavanceerde opties** beschikbaar zijn.
3. Kies eerst **Herstellen** en test de app.
4. Overweeg **Opnieuw instellen** pas na bevestiging dat lokale gegevens veilig zijn.

> [!WAARSCHUWING] Reset kan lokale instellingen of appgegevens wissen. Laat de gebruiker gegevensstatus bevestigen voordat je doorgaat.

Als herstel ontbreekt of niet helpt, volg de app-eigenaar of leverancier in plaats van generieke verwijderstappen.
---
id: windows-bestandstype-verkeerde-app
title: "Bestand opent in de verkeerde Windows-app"
category: servicedesk
subcategory: Windows-apps
description: "Herstel een verkeerde bestandsassociatie zonder bestanden te verplaatsen of onbekende software te installeren."
kind: procedure
platform: Windows 10/11
difficulty: beginner
tags: [bestandsassociatie, standaardapp, Windows]
related: []
status: official
source: Standaard-apps wijzigen in Windows | https://support.microsoft.com/en-us/windows/apps/change-default-apps-in-windows | official | 2026-12-01
---
## Diagnose

Controleer eerst de extensie van het bestand en welke app nu opent. Vraag of het om één type bestand gaat of om alle bestanden van dezelfde app. Een extensie wijzigen verandert niet het bestandsformaat en kan een bestand onbruikbaar maken.

## Aanpak

1. Open **Instellingen > Apps > Standaard-apps**.
2. Zoek op bestandstype, bijvoorbeeld de extensie die in de bestandsnaam staat.
3. Kies een al geïnstalleerde en goedgekeurde app die dat formaat ondersteunt.
4. Open een onbelangrijk testbestand van hetzelfde type en controleer het resultaat.

> [!LET OP] Installeer geen onbekende viewer om één bestand te openen. Een bestandstype kan meerdere legitieme apps hebben; bevestig de gewenste app met de gebruiker.

Als Windows de gewenste app niet aanbiedt, controleer eerst of die app is geïnstalleerd en beheerd. Noteer extensie, gekozen app en gedrag bij de test.
---
id: office-wazig-extern-scherm
title: "Office-apps wazig op een extern scherm"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Onderzoek wazige Office-inhoud na docken, schermwissel of verschillende schaalinstellingen."
kind: troubleshooting
platform: Windows en Microsoft 365 Apps
difficulty: gemiddeld
tags: [Office, scherm, docking, schaal]
related: []
status: official
source: Office-apps wazig op externe beeldschermen | https://support.microsoft.com/en-gb/office/office-apps-appear-the-wrong-size-or-blurry-on-external-monitors | official | 2026-12-01
---
## Diagnose

Vraag of de tekst alleen wazig wordt op één monitor, na aansluiten van een dock of na wijzigen van schaal. Vergelijk dezelfde app op het ingebouwde scherm en op het externe scherm. Wazigheid in andere apps wijst eerder naar Windows-scherminstellingen dan naar Office.

## Aanpak

1. Noteer monitoren, resoluties, schaalpercentages en of de laptop is gedockt.
2. Controleer onder **Instellingen > Systeem > Beeldscherm** de resolutie en schaal van elk scherm.
3. Sluit de betreffende Office-app volledig af en open haar opnieuw nadat de schermconfiguratie is ingesteld.
4. Als het probleem alleen na docken optreedt, test dan af- en aanmelden nadat het dock is aangesloten.

> [!LET OP] Wijzig schermschaling in kleine stappen en noteer de oorspronkelijke waarden, zodat je de werkplek kunt herstellen.

Escaleer met monitorconfiguratie en exacte app als alleen één Office-versie wazig blijft.
---
id: office-bestand-protected-view
title: "Office-bestand opent in Protected View"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Beoordeel waarom Office een document beperkt opent en wanneer bewerken veilig kan worden toegestaan."
kind: troubleshooting
platform: Microsoft 365 Apps
difficulty: beginner
tags: [Protected View, Office, bijlage, beveiliging]
related: []
status: official
source: Wat is Protected View? | https://support.microsoft.com/en-us/office/collab-files/what-is-protected-view | official | 2026-12-01
---
## Diagnose

Protected View opent bestanden uit mogelijk onveilige locaties met beperkte bewerkingsmogelijkheden. Vraag waar het bestand vandaan komt, of de gebruiker het verwachtte en of de afzender via een apart kanaal is bevestigd. Een vertrouwde weergavenaam alleen bewijst de herkomst niet.

## Aanpak

1. Controleer bestandsextensie, afzender en context; open onverwachte bestanden niet verder.
2. Als het bestand verwacht en betrouwbaar is, laat de gebruiker de melding en bestandslocatie beoordelen.
3. Alleen wanneer de bron en inhoud zijn vertrouwd, kan de gebruiker **Bewerken inschakelen** kiezen als de knop beschikbaar is.
4. Als beleid bewerken blokkeert, escaleer naar endpoint- of securitybeheer.

> [!GEVAAR] Schakel Protected View niet standaard uit. Een schadelijk document kan malware uitvoeren zodra bewerken wordt toegestaan.

Klaar als de gebruiker weet waarom de beveiligingsmelding verscheen en een passende route heeft gekozen.
---
id: office-proofing-taal-verkeerd
title: "Office-spellingcontrole gebruikt de verkeerde taal"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Onderscheid de Office-weergavetaal van de taal voor tekstcontrole en corrigeer de juiste instelling."
kind: procedure
platform: Microsoft 365 Apps
difficulty: beginner
tags: [Office, spelling, taal, proofing]
related: []
status: official
source: De taal van Office-menu's en controlehulpmiddelen wijzigen | https://support.microsoft.com/en-us/office/languages/change-the-language-office-uses-in-its-menus-and-proofing-tools | official | 2026-12-01
---
## Diagnose

Office kent aparte instellingen voor menu's en voor de taal waarin tekst wordt geschreven en gecontroleerd. Als menu's goed zijn maar spellingcontrole fout gaat, verander dan niet de algemene weergavetaal. Controleer ook of het probleem in één document zit of in alle documenten.

## Aanpak

1. Selecteer in Word de betrokken tekst en open **Controleren > Taal > Controletaal instellen**.
2. Kies de taal die bij die tekst past; pas de instelling op geselecteerde tekst toe als alleen een deel anders is.
3. Controleer onder **Bestand > Opties > Taal** of de gewenste auteurstaal en controlehulpmiddelen beschikbaar zijn.
4. Test met een nieuw document of een korte proefzin.

Klaar als de juiste woorden worden herkend zonder de Office-menu's of taal van andere documenten onbedoeld te wijzigen.
---
id: excel-formules-berekenen-niet
title: "Excel-formules worden niet opnieuw berekend"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Controleer de berekeningsmodus voordat je formules herschrijft of gegevens opnieuw invoert."
kind: troubleshooting
platform: Excel voor Windows en web
difficulty: beginner
tags: [Excel, formule, berekening, werkmap]
related: []
status: official
source: Formule-herberekening in Excel wijzigen | https://support.microsoft.com/en-gb/excel/change-formula-recalculation-iteration-or-precision-in-excel | official | 2026-12-01
---
## Diagnose

Als een formule zichtbaar blijft maar het resultaat niet verandert na een invoerwijziging, kan de werkmap handmatig rekenen. Controleer of het om één formule, één werkblad of meerdere geopende werkmappen gaat. Een tekstnotatie in een cel kan daarnaast verhinderen dat ingevoerde inhoud als formule wordt behandeld.

## Aanpak

1. Open **Formules > Berekeningsopties** en noteer of de modus **Automatisch** of **Handmatig** is.
2. Controleer bij handmatige modus eerst met de eigenaar of uitgestelde berekening bewust is ingesteld.
3. Als automatisch rekenen gewenst is, stel dit volgens de werkmapafspraak in en laat de werkmap opnieuw berekenen.
4. Test één bekende formule en controleer of het resultaat overeenkomt met de broncellen.

> [!LET OP] In de Excel-desktopapp kan een wijziging in de berekeningsmodus ook andere open werkmappen beïnvloeden.

Bewaar vóór wijzigingen een kopie als de werkmap bedrijfskritische uitkomsten bevat.
---
id: excel-werkblad-cellen-beveiligd
title: "Excel-cellen kunnen niet worden bewerkt"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Bepaal of een werkblad beveiligd is, gedeeld is of alleen-lezen opent voordat je om een wachtwoord vraagt."
kind: troubleshooting
platform: Microsoft Excel
difficulty: beginner
tags: [Excel, werkbladbeveiliging, bewerken, alleen-lezen]
related: []
status: official
source: Beveiliging en bescherming in Excel | https://support.microsoft.com/en-us/excel/protection-and-security-in-excel | official | 2026-12-01
---
## Diagnose

Controleer of alle cellen geblokkeerd zijn of slechts specifieke invoervelden. Een beveiligd werkblad kan bewust formules beschermen terwijl invoercellen open blijven. Vraag of het bestand van de eigenaar, SharePoint of een e-mailbijlage komt en of de gebruiker bewerkingsrechten heeft.

## Aanpak

1. Controleer de titelbalk op alleen-lezen of Protected View.
2. Kijk of het tabblad **Controleren** een melding over bladbeveiliging toont.
3. Vraag de bestandseigenaar of de gebruiker toegang heeft en welke cellen bewerkbaar horen te zijn.
4. Laat alleen een bevoegde eigenaar de beveiliging aanpassen of het wachtwoord verstrekken.

> [!WAARSCHUWING] Beveiliging verwijderen of omzeilen kan formules, controles of goedgekeurde invoerprocessen beschadigen. Microsoft waarschuwt dat bladbeveiliging geen vertrouwelijkheid verschaft; deel gevoelige gegevens dus niet op basis van alleen die beveiliging.

Leg vast of het gaat om bewerkingsrechten, bladbeveiliging of bestandstoegang.
---
id: excel-externe-koppeling-verouderd
title: "Excel externe koppeling toont verouderde waarden"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Controleer de bronstatus van workbook-koppelingen en werk alleen bijgewerkte gegevens bij na broncontrole."
kind: troubleshooting
platform: Microsoft Excel
difficulty: gemiddeld
tags: [Excel, koppelingen, externe werkmap, gegevens]
related: []
status: official
source: Werkmapkoppelingen beheren | https://support.microsoft.com/en-us/excel/manage-workbook-links | official | 2026-12-01
---
## Diagnose

Een externe koppeling kan een eerder opgeslagen waarde tonen als de bron is verplaatst, niet beschikbaar is of niet is bijgewerkt. Vraag wanneer de waarde voor het laatst klopte en waar de bronwerkmap hoort te staan. Controleer of de eigenaar verwacht dat deze werkmap externe gegevens ververst.

## Aanpak

1. Open **Gegevens > Werkmapkoppelingen** en bekijk welke bron wordt genoemd.
2. Controleer met de eigenaar of de bron nog bestaat en of de gebruiker toegang heeft.
3. Werk alleen de bedoelde koppeling bij nadat de bron en de gegevensverwachting zijn bevestigd.
4. Test één bekende waarde en noteer of de bronstatus geldig is.

> [!WAARSCHUWING] **Koppeling verbreken** zet formules om in huidige waarden en kan niet ongedaan worden gemaakt. Sla eerst een aparte kopie op en wijzig dit alleen met goedkeuring van de eigenaar.

Escalatie bevat bronlocatie, koppelingstatus, tijdstip en voorbeeldcel.
---
id: excel-werkmap-beschadigd
title: "Beschadigde Excel-werkmap veilig herstellen"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Beperk dataverlies wanneer Excel een werkmap als beschadigd meldt en bewaar het origineel."
kind: procedure
platform: Microsoft Excel
difficulty: gemiddeld
tags: [Excel, werkmap, herstel, gegevensverlies]
related: []
status: official
source: Een beschadigde werkmap herstellen | https://support.microsoft.com/en-us/excel/repairing-a-corrupted-workbook | official | 2026-12-01
---
## Eerste controle

Noteer waar de fout verschijnt en of de werkmap lokaal, op een netwerkschijf of in een cloudbibliotheek staat. Controleer of andere gebruikers hetzelfde bestand kunnen openen en of een eerdere versie beschikbaar is. Vermijd herhaald opslaan over het origineel zolang de inhoud niet gecontroleerd is.

## Aanpak

1. Maak met toestemming een werkkopie en bewaar het oorspronkelijke bestand ongewijzigd.
2. Test of een eerdere versie of een lokale/cloudkopie normaal opent.
3. Gebruik alleen de ingebouwde hersteloptie van Excel op de kopie; beoordeel daarna formules, tabbladen, koppelingen en opmaak.
4. Vergelijk belangrijke totalen met een bekende bron of eigenaar voordat de herstelde versie wordt teruggezet.

> [!WAARSCHUWING] Herstel kan onderdelen verwijderen of vervangen. Publiceer of overschrijf het origineel niet voordat de eigenaar de uitkomst heeft bevestigd.

Escalatie bevat locatie, laatste bekende werkende versie en exacte melding.
---
id: office-cloudlink-openvoorkeur
title: "Cloudbestandskoppeling opent in verkeerde Office-app"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Controleer of Office-links in desktop-apps of in de browser horen te openen."
kind: procedure
platform: Microsoft 365 Apps voor Windows
difficulty: beginner
tags: [Office, SharePoint, OneDrive, koppeling]
related: []
status: official
source: Bestandskoppelingen vanuit Teams en Outlook openen in Microsoft 365-apps | https://support.microsoft.com/en-us/office/collab-files/open-file-links-directly-in-microsoft-365-desktop-apps-from-teams-and-classic-outlook | official | 2026-12-01
---
## Diagnose

Bevestig of het om een SharePoint- of OneDrive-bestandslink gaat en welke app volgens de organisatie gebruikt hoort te worden. Een browserweergave en een desktopapp kunnen verschillende aanmeldsessies gebruiken. Test daarom of de gebruiker in de bedoelde omgeving met het werkaccount is aangemeld.

## Aanpak

1. Open in Word, Excel, PowerPoint of klassiek Outlook **Bestand > Opties > Geavanceerd**.
2. Controleer de voorkeur voor het openen van cloudbestanden: **Desktop** of **Browser**.
3. Pas de keuze alleen aan als deze overeenkomt met het gewenste werkproces; de voorkeur kan door meerdere Office-apps worden gedeeld.
4. Open dezelfde link opnieuw en controleer account, rechten en bewerkmodus.

Als de link blanco opent of een fout geeft, test de bibliotheek rechtstreeks in SharePoint en leg de linksoort vast. De instelling verandert niet de toegangsrechten van de gebruiker.
---
id: outlook-oudere-mail-zoeken
title: "Outlook vindt oudere e-mail niet"
category: servicedesk
subcategory: Outlook zoeken
description: "Controleer zoekbereik, verwijderde items en lokale synchronisatieperiode wanneer oude berichten ontbreken."
kind: troubleshooting
platform: Outlook voor Microsoft 365
difficulty: beginner
tags: [Outlook, zoeken, oudere e-mail, synchronisatie]
related: []
status: official
source: Zoekproblemen in Outlook oplossen | https://support.microsoft.com/en-us/outlook/troubleshooting-outlook-search-issues | official | 2026-12-01
---
## Diagnose

Vraag naar een afzender, onderwerp en ruwe datum van een bericht dat ontbreekt. Controleer eerst of het bericht in de webversie of in een bekende map te vinden is. In klassiek Outlook kan de lokale synchronisatieperiode bepalen hoe ver terug lokaal beschikbare e-mail gaat; in nieuw Outlook verschillen de instellingen.

## Aanpak

1. Kies de mailbox of map waarin het bericht hoort en herhaal de zoekopdracht met een uniek woord uit onderwerp of tekst.
2. Controleer of **Verwijderde items** bij de zoekresultaten hoort.
3. Vergelijk met Outlook op het web. Als het bericht daar wel staat, onderzoek de lokale zoek- of synchronisatie-instelling.
4. Noteer Outlook-versie, zoekbereik, datum en resultaat per client.

> [!LET OP] Verwijder of herstel geen mailboxgegevens tijdens diagnose. De zoekuitkomst is geen bewijs dat een bericht definitief ontbreekt.

Escaleer als zoeken in web en client verschillende resultaten blijft geven.
---
id: outlook-gedeelde-mailbox-zoeken
title: "Outlook zoeken in een gedeelde mailbox"
category: servicedesk
subcategory: Outlook zoeken
description: "Controleer de geselecteerde mailbox en zoekscope wanneer berichten uit een gedeelde mailbox ontbreken."
kind: troubleshooting
platform: Outlook voor Microsoft 365
difficulty: gemiddeld
tags: [Outlook, gedeelde mailbox, zoeken, scope]
related: []
status: official
source: Zoekproblemen in Outlook oplossen | https://support.microsoft.com/en-us/outlook/troubleshooting-outlook-search-issues | official | 2026-12-01
---
## Diagnose

Een zoekopdracht vanuit de persoonlijke inbox kan resultaten in een gedeelde mailbox missen. Vraag naar de naam van de gedeelde mailbox en de map waarin het bericht verwacht wordt. Controleer daarnaast of de gebruiker die mailbox kan openen en of zoeken daar wel werkt.

## Aanpak

1. Selecteer in de mappenlijst de gedeelde mailbox of de map waar het bericht hoort.
2. Stel de scope in op de huidige map of mailbox in plaats van alle mailboxen.
3. Zoek op een onderscheidende combinatie, bijvoorbeeld afzender plus een woord uit het onderwerp.
4. Vergelijk de resultaten met Outlook op het web als de client geen verwachte berichten vindt.

De Microsoft-stappen verschillen tussen klassiek en nieuw Outlook; noteer daarom welke versie is gebruikt. Vraag geen mailboxwachtwoord: een gedeelde mailbox wordt via het persoonlijke account en toegekende rechten geopend.

Escaleer als openen wel werkt maar zoeken alleen voor deze mailbox leeg blijft.
---
id: outlook-regel-werkt-niet
title: "Outlook-regel werkt niet in nieuwe Outlook"
category: servicedesk
subcategory: Outlook-regels
description: "Onderscheid een defecte regel van een clientregel of actie die nieuwe Outlook niet ondersteunt."
kind: troubleshooting
platform: Outlook voor Microsoft 365
difficulty: gemiddeld
tags: [Outlook, regels, nieuwe Outlook, mail]
related: []
status: official
source: Een kapotte regel in Outlook aanpassen of herstellen | https://support.microsoft.com/en-us/outlook/mail/edit-or-fix-a-broken-rule-in-outlook | official | 2026-12-01
---
## Diagnose

Vraag welke afzender, voorwaarden en actie de regel gebruikt en of hij ooit heeft gewerkt. Stel vast of de gebruiker klassiek Outlook, nieuw Outlook of de webversie gebruikt. Sommige oude clientregels werken alleen wanneer klassiek Outlook op een apparaat actief is; niet elke voorwaarde of actie wordt in alle versies ondersteund.

## Aanpak

1. Open de regels in de gebruikte Outlook-versie en kijk of er een foutwaarschuwing staat.
2. Controleer of de bedoelde map bestaat en of de regelvolgorde of een eerdere regel het bericht al verplaatst.
3. Vergelijk de gebruikte voorwaarde en actie met de mogelijkheden in die versie.
4. Als een clientregel niet wordt ondersteund, maak met de eigenaar een ondersteunde serverregel of laat de regel in de bedoelde client draaien.

> [!LET OP] Verwijder regels niet in bulk; maak eerst een inventaris of schermafbeelding.

Test met een nieuw, onschadelijk bericht en leg vast welke versie de regel uitvoert.
---
id: outlook-bijlage-geblokkeerd
title: "Outlook-bijlage is geblokkeerd"
category: servicedesk
subcategory: Outlook en e-mailbeveiliging
description: "Beoordeel een geblokkeerde bijlage via bestandstype en organisatiebeleid zonder beveiliging te omzeilen."
kind: troubleshooting
platform: Outlook
difficulty: beginner
tags: [Outlook, bijlage, bestandstype, beveiliging]
related: []
status: official
source: Geblokkeerde bijlagen in Outlook | https://support.microsoft.com/en-us/outlook/blocked-attachments-in-outlook | official | 2026-12-01
---
## Diagnose

Vraag naar de bestandsextensie, afzender en reden waarom de bijlage nodig is. Outlook kan bepaalde typen blokkeren omdat ze uitvoerbaar zijn of een risico vormen. Een wijziging van de bestandsnaam is geen veilige manier om een geblokkeerd bestand te openen.

## Aanpak

1. Laat de gebruiker de volledige bestandsnaam en extensie noteren zonder het bestand te openen.
2. Controleer of de afzender de bijlage verwachtte en of een goedgekeurde deelomgeving beschikbaar is.
3. Als het zakelijk noodzakelijk is, laat de beheerder beoordelen of een goedgekeurde alternatieve overdracht mogelijk is.
4. Controleer de mailbeveiligingsmelding en voeg die toe aan de ticketregistratie.

> [!GEVAAR] Vraag de gebruiker geen extensie te wijzigen, archief te versleutelen of beveiligingsinstelling te omzeilen. Een geblokkeerde bijlage kan schadelijke code bevatten.

Sluit af met een veilige manier om het bestand te ontvangen of escaleer naar securitybeheer.
---
id: outlook-ontvangersuggestie-verkeerd
title: "Outlook stelt de verkeerde ontvanger voor"
category: servicedesk
subcategory: Outlook en e-mail
description: "Controleer contactbron en ontvangersuggesties voordat een bericht naar een mogelijk verkeerd adres wordt verzonden."
kind: troubleshooting
platform: Outlook voor Microsoft 365
difficulty: beginner
tags: [Outlook, automatisch aanvullen, ontvanger, adresboek]
related: []
status: official
source: Voorgestelde ontvangers beheren in Outlook | https://support.microsoft.com/en-gb/outlook/mail/manage-suggested-recipients-in-the-to-cc-and-bcc-fields-in-outlook | official | 2026-12-01
---
## Diagnose

Een suggestie kan komen uit persoonlijke contacten, de organisatieadreslijst of eerder gebruikte adressen. Controleer het volledige e-mailadres vóór verzending; alleen dezelfde naam is onvoldoende om de juiste persoon vast te stellen. Vraag of de suggestie in alle Outlook-versies verschijnt of alleen op één apparaat.

## Aanpak

1. Open het adresboek vanuit het opstelvenster en zoek de persoon in de organisatieadreslijst.
2. Vergelijk het volledige adres en de organisatie met het bedoelde contact.
3. Werk persoonlijke contactgegevens bij via de contactbron; vraag de directorybeheerder om organisatiegegevens te corrigeren.
4. Als een suggestie eerder is gebruikt, controleer de accountinstellingen voor voorgestelde contacten; de bron verschilt per Outlook-versie en accounttype.

> [!WAARSCHUWING] Verstuur geen testbericht naar een mogelijk verkeerd adres, zeker niet met vertrouwelijke inhoud. Verwijderen van een suggestie wist niet noodzakelijk de broncontactpersoon.

Klaar als het correcte adres uit een beheerde bron wordt gekozen en bevestigd.
---
id: outlook-handtekening-ontbreekt
title: "Outlook-handtekening ontbreekt of verschilt per apparaat"
category: servicedesk
subcategory: Outlook en e-mail
description: "Controleer account, Outlook-versie en standaardkeuze wanneer een e-mailhandtekening ontbreekt."
kind: troubleshooting
platform: Outlook voor Microsoft 365
difficulty: beginner
tags: [Outlook, handtekening, account, apparaat]
related: []
status: official
source: Een e-mailhandtekening toevoegen of wijzigen in Outlook | https://support.microsoft.com/en-us/outlook/mail/how-to-add-and-change-an-email-signature-in-outlook | official | 2026-12-01
---
## Diagnose

Controleer of de handtekening ontbreekt in nieuwe berichten, antwoorden of alle berichten. Handtekeningen kunnen per account en Outlook-variant verschillen; klassiek Outlook kan ze lokaal op één apparaat bewaren. Een werk- en persoonlijk account kunnen daarom elk een eigen instelling hebben.

## Aanpak

1. Stel vast of de gebruiker nieuw Outlook, klassiek Outlook of Outlook op het web gebruikt.
2. Open de handtekeninginstellingen en controleer zowel het geselecteerde account als de standaardkeuze voor nieuwe berichten en antwoorden.
3. Maak zo nodig een testbericht zonder ontvanger en controleer opmaak en links.
4. Vergelijk met een tweede apparaat alleen nadat de handtekening in het juiste account is opgeslagen.

> [!LET OP] Verwijder geen bestaande handtekeningen voordat de gewenste tekst en logo's zijn veiliggesteld.

Als de instelling niet synchroniseert, leg Outlook-versie, accounttype en apparaat vast en volg de account-specifieke documentatie.
---
id: outlook-per-ongeluk-offline
title: "Outlook staat per ongeluk offline"
category: servicedesk
subcategory: Outlook en e-mail
description: "Herken de offline status in klassiek Outlook en onderscheid die van een server- of netwerkstoring."
kind: troubleshooting
platform: Outlook voor Windows
difficulty: beginner
tags: [Outlook, offline, verzenden, ontvangen]
related: []
status: official
source: Offline werken in Outlook voor Windows | https://support.microsoft.com/en-us/outlook/getstarted/how-to-work-offline-in-outlook-for-windows | official | 2026-12-01
---
## Diagnose

Als berichten in Postvak UIT blijven staan en de statusbalk **Offline werken** toont, kan klassiek Outlook bewust offline staan. Een melding **Verbinding verbroken** wijst ook op een verbindingsprobleem en vraagt een andere diagnose. Nieuw Outlook heeft andere offline mogelijkheden.

## Aanpak

1. Noteer de status onderaan Outlook en controleer of de knop **Offline werken** op het tabblad **Verzenden/ontvangen** actief is.
2. Als klassiek Outlook bewust offline staat, schakel die stand via dezelfde knop uit.
3. Wacht tot de verbindingsstatus verandert en test met een niet-gevoelige conceptmail.
4. Blijft Outlook verbroken, vergelijk dan met webmail en controleer netwerkstatus voordat je profielinstellingen wijzigt.

> [!LET OP] Een bericht in Postvak UIT kan al verzendpogingen bevatten. Controleer eerst of het bericht is aangekomen voordat je het opnieuw verstuurt.

Noteer clientvariant en status voor escalatie als de verbinding niet herstelt.
---
id: outlook-links-openen-edge
title: "Outlook- en Teams-links openen in Edge"
category: servicedesk
subcategory: Outlook en Microsoft Teams
description: "Onderscheid de Windows-standaardbrowser van de aparte browserkeuze voor links vanuit Outlook en Teams."
kind: procedure
platform: Windows en Microsoft 365
difficulty: beginner
tags: [Outlook, Teams, Edge, browser]
related: []
status: official
source: Webkoppelingen vanuit Outlook en Teams openen in Microsoft Edge | https://support.microsoft.com/en-us/outlook/web-links-from-outlook-emails-and-teams-chats-open-in-microsoft-edge | official | 2026-12-01
---
## Diagnose

Controleer of Edge alleen opent vanuit Outlook of Teams, terwijl andere Windows-koppelingen de ingestelde browser gebruiken. Deze apps kunnen een eigen voorkeur voor webkoppelingen hebben. Dat betekent niet automatisch dat Windows' standaardbrowser is gewijzigd.

## Aanpak

1. Open Outlook-instellingen en zoek naar de optie voor de browser waarin koppelingen uit Outlook worden geopend.
2. Controleer de gekozen browser; in klassiek Outlook staat de keuze onder **Bestand > Opties > Geavanceerd**.
3. Kies de door de organisatie toegestane voorkeur en test een onschadelijke webkoppeling.
4. Houd er rekening mee dat wijziging in Outlook ook invloed kan hebben op Teams-links.

> [!LET OP] Een werkaccount kan bewust een aparte browser vereisen om de juiste aanmeldidentiteit te gebruiken. Vraag beheer om bevestiging voordat je dit beleid wijzigt.

Leg vast welke app de link opende en welke browserkeuze zichtbaar was.
---
id: outlook-agenda-uitnodiging-ontbreekt
title: "Gedeelde Outlook-agenda-uitnodiging ontbreekt"
category: servicedesk
subcategory: Outlook-agenda
description: "Zoek uit of de agenda-uitnodiging ontbreekt, niet geaccepteerd is of in een andere Outlook-weergave staat."
kind: troubleshooting
platform: Outlook voor Microsoft 365
difficulty: beginner
tags: [Outlook, agenda, delen, uitnodiging]
related: []
status: official
source: Iemands agenda beheren in Outlook op het web | https://support.microsoft.com/en-us/outlook/manage-someone-else-s-calendar-in-outlook-on-the-web | official | 2026-12-01
---
## Diagnose

Vraag wie de agenda heeft gedeeld en wanneer de uitnodiging is verstuurd. Controleer of die naar het werkadres ging en of het bericht mogelijk in een andere map staat. Een agenda kan pas in de agendaweergave verschijnen nadat de uitnodiging is geaccepteerd of opnieuw is toegevoegd.

## Aanpak

1. Zoek in Outlook op naam van de eigenaar en onderwerp van de uitnodiging.
2. Controleer of de gedeelde agenda al in de lijst staat maar verborgen of uitgeschakeld is.
3. Als er geen uitnodiging is ontvangen, vraag de eigenaar om opnieuw te delen vanuit Outlook op het web.
4. Als er geen knop **Accepteren** staat, probeer Outlook op het web en controleer daarna de agendaweergave.

De gebruiker kan niet vanuit Outlook zelf toestemming aanvragen; de eigenaar moet delen. Vraag geen toegang via andermans account. Escaleer als opnieuw delen niet aankomt.
---
id: outlook-agenda-delegeren-rechten
title: "Rechten voor Outlook-agendadelegering vaststellen"
category: servicedesk
subcategory: Outlook-agenda
description: "Maak onderscheid tussen agenda lezen, items bewerken en namens de eigenaar uitnodigingen afhandelen."
kind: reference
platform: Outlook voor Microsoft 365
difficulty: gemiddeld
tags: [Outlook, agenda, delegering, rechten]
related: []
status: official
source: Iemands agenda beheren in Outlook op het web | https://support.microsoft.com/en-us/outlook/manage-someone-else-s-calendar-in-outlook-on-the-web | official | 2026-12-01
---
## Rechten onderscheiden

Een gebruiker kan een agenda zien zonder afspraken te mogen wijzigen. Bewerken vereist passende rechten van de eigenaar; handelen namens de eigenaar is een aparte delegatierol. Privé-items kunnen bovendien afzonderlijk beperkt zijn. Noteer daarom de gewenste handeling in plaats van alleen “agenda delen”.

## Diagnose en aanpak

1. Vraag of de gebruiker wil lezen, afspraken toevoegen/wijzigen of uitnodigingen namens iemand beantwoorden.
2. Laat de agenda-eigenaar in Outlook op het web de juiste deel- of delegatietoegang instellen.
3. Laat de gebruiker de uitnodiging accepteren en de gedeelde agenda zichtbaar maken.
4. Test met een niet-kritische afspraak en controleer onder welk account de wijziging verschijnt.

> [!WAARSCHUWING] Verleen geen ruimere agenda- of privé-itemrechten dan nodig. Een uitnodiging alleen bewijst niet dat de gebruiker edit- of delegatierechten heeft.

Als de rechten zijn aangepast maar gedrag niet verandert, leg de exacte rol, client en test vast.
---
id: teams-meldingen-ontbreken
title: "Teams-desktopmeldingen komen niet binnen"
category: servicedesk
subcategory: Microsoft Teams
description: "Controleer zowel Teams-meldingsinstellingen als de meldingsinstellingen van Windows."
kind: troubleshooting
platform: Teams voor Windows
difficulty: beginner
tags: [Teams, meldingen, Windows, activiteit]
related: []
status: official
source: Meldingen beheren in Microsoft Teams | https://support.microsoft.com/en-us/teams/notifications-settings/manage-notifications-in-microsoft-teams | official | 2026-12-01
---
## Diagnose

Bepaal of meldingen ontbreken voor chats, vergaderingen of alle Teams-activiteit. Controleer ook of meldingen wel in de Teams-activiteitsfeed verschijnen. Als de feed activiteit toont maar Windows geen banners, ligt het waarschijnlijk aan de meldinginstelling of focusmodus op het apparaat.

## Aanpak

1. Open Teams **Instellingen > Meldingen en activiteit** en controleer de relevante categorie.
2. Controleer Windows **Instellingen > Systeem > Meldingen** en of Teams banners mag tonen.
3. Controleer **Niet storen** en eventuele regels die meldingen tijdens volledig scherm of schermduplicatie dempen.
4. Test met een nieuwe chatmelding en noteer of die in de feed, als banner of nergens verschijnt.

De beschikbare opties verschillen per Teams-versie en apparaat. Laat organisatiebeleid door beheer controleren als instellingen grijs zijn.

Klaar als de gekozen categorie meldingen levert en de test in de feed én Windows verschijnt.
---
id: teams-kanaalmeldingen-instellen
title: "Meldingen voor een Teams-kanaal ontbreken"
category: servicedesk
subcategory: Microsoft Teams
description: "Controleer kanaalspecifieke meldingen en onderscheid een gedempte melding van ontbrekende kanaaltoegang."
kind: troubleshooting
platform: Microsoft Teams
difficulty: beginner
tags: [Teams, kanaal, meldingen, teamsite]
related: []
status: official
source: Meldingen beheren in Microsoft Teams | https://support.microsoft.com/en-us/teams/notifications-settings/manage-notifications-in-microsoft-teams | official | 2026-12-01
---
## Diagnose

Vraag of de gebruiker kanaalberichten kan openen en of alleen meldingen ontbreken. Een gebruiker met toegang kan meldingen voor een specifiek kanaal hebben gedempt, terwijl activiteit wel zichtbaar blijft. Als het kanaal zelf ontbreekt of niet toegankelijk is, volg dan het toegangsproces van het team.

## Aanpak

1. Open het kanaal en kijk bij de kanaalopties naar **Kanaalmeldingen**.
2. Controleer of nieuwe berichten, vermeldingen en threadreacties gewenst zijn.
3. Controleer daarnaast de algemene Teams-instelling voor kanaal- en chatmeldingen.
4. Test met een nieuw bericht na instelling; oude activiteit wordt niet noodzakelijk opnieuw gemeld.

> [!LET OP] Meldingen inschakelen maakt een privé- of gedeeld kanaal niet toegankelijk. Wijzig lidmaatschap alleen na goedgekeurde aanvraag.

Noteer kanaaltype, gewenste melding en of een testbericht in de Activiteit-feed verschijnt.
---
id: teams-activiteitsfeed-vinden
title: "Teams-vermelding ontbreekt in Activiteit"
category: servicedesk
subcategory: Microsoft Teams
description: "Gebruik filters en de juiste feedweergave om vermeldingen en ongelezen activiteit terug te vinden."
kind: troubleshooting
platform: Microsoft Teams
difficulty: beginner
tags: [Teams, Activiteit, vermelding, feed]
related: []
status: official
source: De Activiteit-feed in Microsoft Teams gebruiken | https://support.microsoft.com/en-us/teams/notifications-settings/explore-the-activity-feed-in-microsoft-teams | official | 2026-12-01
---
## Diagnose

Een vermelding kan in de Activiteit-feed staan zonder als pop-upmelding zichtbaar te zijn. Vraag naar de afzender, het team of kanaal en het geschatte tijdstip. Controleer of de feed op **Ongelezen** of **Vermeldingen** is gefilterd.

## Aanpak

1. Open **Activiteit** in Teams en verwijder filters die alleen ongelezen items of een bepaald type activiteit tonen.
2. Zoek op naam of trefwoord en controleer of het bericht in chat of kanaal staat.
3. Controleer de kanaal- en algemene meldingsvoorkeuren als de activiteit bestaat maar geen waarschuwing gaf.
4. Weet dat feeditems niet onbeperkt beschikbaar blijven; Microsoft beschrijft een bewaartermijn voor deze feed.

Als de gebruiker het bericht niet kan openen, behandel dat als een toegangsprobleem en niet als een meldingsprobleem. Noteer feedfilter, berichtsoort en client.
---
id: teams-status-duur-herstellen
title: "Teams-status blijft op Afwezig of Niet storen"
category: servicedesk
subcategory: Microsoft Teams
description: "Controleer de ingestelde statusduur en laat Teams de status opnieuw op basis van activiteit bepalen."
kind: troubleshooting
platform: Microsoft Teams
difficulty: beginner
tags: [Teams, aanwezigheid, status, niet-storen]
related: []
status: official
source: Uw status wijzigen in Microsoft Teams | https://support.microsoft.com/en-us/teams/notifications-settings/change-your-status-in-microsoft-teams | official | 2026-12-01
---
## Diagnose

Vraag welke status wordt getoond, op welke clients en sinds wanneer. De status kan handmatig met een duur zijn ingesteld. Teams past aanwezigheid daarnaast aan op basis van activiteit, agenda en apparaatstatus; de weergave kan dus veranderen zonder dat een storing bestaat.

## Aanpak

1. Open het profielmenu en controleer de huidige status en de ingestelde duur.
2. Als een vaste duur is verlopen of niet meer gewenst is, stel een passende statusduur in of kies **Status opnieuw instellen**.
3. Controleer of Teams actief is en of de agenda een vergadering aangeeft.
4. Vergelijk met Teams op het web als alleen de desktopclient afwijkend lijkt.

> [!LET OP] Zet de status niet op **Beschikbaar** als de gebruiker niet bereikbaar wil zijn; gebruik de juiste aanwezigheid volgens het werkproces.

Noteer status, duur, agenda-effect en client als de weergave niet verandert.
---
id: teams-opnameknop-beleid
title: "Teams-opnameknop is niet beschikbaar"
category: servicedesk
subcategory: Microsoft Teams
description: "Onderscheid een gastrol, deelnemersrol en organisatiebeleid bij een ontbrekende opnameknop."
kind: troubleshooting
platform: Microsoft Teams
difficulty: gemiddeld
tags: [Teams, opname, vergadering, beleid]
related: []
status: official
source: Ik kan een vergadering niet opnemen in Microsoft Teams | https://support.microsoft.com/en-au/teams/meetings/i-can-t-record-a-meeting-in-microsoft-teams | official | 2026-12-01
---
## Diagnose

Vraag of de gebruiker organisator, co-organisator, presentator, interne deelnemer of gast is en welke tooltip bij de opnameknop staat. De knop kan ontbreken omdat gasten niet mogen opnemen, de organisator niet onder opnamebeleid valt of de vergaderingopties opnemen uitsluiten.

## Aanpak

1. Controleer de exacte melding bij de opnameknop en noteer rol en organisatie van de gebruiker.
2. Vraag een deelnemer uit de organisatie om te controleren of de opnameoptie voor die vergadering beschikbaar is.
3. Als beleid de functie blokkeert, escaleer naar Teams-beheer; servicedesk kan dit niet per gebruiker omzeilen.
4. Test na eventuele beleidswijziging pas wanneer die wijziging is doorgevoerd.

> [!LET OP] Een opname bevat mogelijk persoonsgegevens of vertrouwelijke vergaderinginhoud. Controleer organisatiebeleid en toestemming voordat je een alternatief opneemt.

Leg vergaderingstype, rol en tooltip vast; beloof geen opname zolang rechten niet bevestigd zijn.
---
id: teams-opname-terugvinden
title: "Teams-opname niet zichtbaar na de vergadering"
category: servicedesk
subcategory: Microsoft Teams
description: "Controleer de vergaderingscontext, deelnemersrechten en verwerking voordat een opname als verloren wordt aangemerkt."
kind: troubleshooting
platform: Microsoft Teams
difficulty: gemiddeld
tags: [Teams, opname, SharePoint, OneDrive]
related: []
status: official
source: Vergaderopnamen starten, stoppen en terugvinden in Teams | https://support.microsoft.com/en-us/teams/meetings/start-stop-and-find-meeting-recordings-in-microsoft-teams | official | 2026-12-01
---
## Diagnose

Een opname verschijnt niet noodzakelijk meteen op dezelfde plek. Bepaal of het een kanaalvergadering, privévergadering of groepsgesprek was en wie de opname startte. De opslaglocatie en kijkrechten hangen af van het type vergadering en de toegangsrechten op het bestand.

## Aanpak

1. Controleer de vergaderingchat en de relevante kanaalbestandenlocatie.
2. Vraag de organisator of de opname daadwerkelijk is gestart en beëindigd; een poging zonder bevestiging kan ontbreken.
3. Controleer of de gebruiker deelnam en of die toegang heeft tot de bijbehorende locatie.
4. Laat de organisator dezelfde opname zoeken voordat beheer herstelmaatregelen uitvoert.

> [!WAARSCHUWING] Verander SharePoint- of OneDrive-rechten niet om een opname zichtbaar te maken zonder goedkeuring van de eigenaar.

Noteer vergadertype, organisator, datum en opslaglocatie. Escaleer als niemand met passende rechten de opname kan vinden.
---
id: onenote-notitieblok-sync-fout
title: "OneNote-notitieblok synchroniseert niet"
category: servicedesk
subcategory: Microsoft 365 Apps
description: "Vergelijk OneNote op het web met de desktopapp en bescherm wijzigingen die nog niet zijn gesynchroniseerd."
kind: troubleshooting
platform: OneNote voor Microsoft 365
difficulty: gemiddeld
tags: [OneNote, synchronisatie, notitieblok, cloud]
related: []
status: official
source: Problemen oplossen met synchronisatie in OneNote | https://support.microsoft.com/en-us/onenote/onenote-help-and-learning/fix-issues-when-you-can-t-sync-onenote | official | 2026-12-01
---
## Diagnose

Noteer de naam van het notitieblok, de fouttekst en of het in OneDrive of SharePoint staat. Controleer eerst of de meest recente notities in de desktopapp en in de webversie overeenkomen. Zo bepaal je of de gegevens al op de cloud staan of alleen lokaal aanwezig zijn.

## Aanpak

1. Controleer netwerkverbinding en eventuele service-impact.
2. Open het notitieblok in OneNote op het web en vergelijk de laatste bekende wijzigingen.
3. Controleer in de desktopapp de synchronisatiestatus en noteer eventuele foutmelding.
4. Laat de gebruiker de nieuwste niet-gesynchroniseerde notities veiligstellen voordat een notitieblok wordt gesloten of opnieuw geopend.

> [!WAARSCHUWING] Afmelden, verwijderen of opnieuw installeren kan niet-gesynchroniseerde notities kwijtraken. Doe dit niet voordat de wijzigingen zijn veiliggesteld.

Bij een SharePoint-notitieblok escaleren naar de beheerder van de site met locatie, fouttekst en tijdstip.
---
id: onedrive-bestand-offline-beschikbaar
title: "OneDrive-bestand is offline niet beschikbaar"
category: servicedesk
subcategory: OneDrive en SharePoint
description: "Controleer Files On-Demand en markeer alleen benodigde bestanden als lokaal beschikbaar."
kind: troubleshooting
platform: OneDrive voor Windows
difficulty: beginner
tags: [OneDrive, offline, Files On-Demand, bestand]
related: []
status: official
source: Ruimte besparen met OneDrive Files On-Demand voor Windows | https://support.microsoft.com/en-us/onedrive/save-disk-space-with-onedrive-files-on-demand-for-windows | official | 2026-12-01
---
## Diagnose

Een online-only bestand staat in Verkenner maar is niet volledig op het apparaat opgeslagen. Controleer of de pc internet heeft en of OneDrive met het juiste werkaccount is aangemeld. Vraag of offline toegang nodig is voor één bestand, een map of veel bestanden.

## Aanpak

1. Controleer de status van OneDrive en open het bestand terwijl de pc online is.
2. Klik met rechts op het bestand of de map en kies **Altijd behouden op dit apparaat** als offline gebruik echt nodig is.
3. Wacht tot de download is voltooid en test het bestand met netwerkverbinding uit volgens de lokale procedure.
4. Maak alleen geselecteerde mappen offline beschikbaar om onverwacht schijfgebruik te voorkomen.

> [!LET OP] Lokaal beschikbaar maken downloadt gegevens en gebruikt schijfruimte; stem grote mappen af met gebruiker of beheer.

Klaar als het bestand zonder netwerk opent en OneDrive geen synchronisatiefout meldt.
---
id: onedrive-bestandsnaam-sync-fout
title: "OneDrive-bestandsnaam synchroniseert niet"
category: servicedesk
subcategory: OneDrive en SharePoint
description: "Zoek naar niet-ondersteunde tekens of namen en herstel synchronisatie zonder koppelingen onbedoeld te breken."
kind: troubleshooting
platform: OneDrive en SharePoint
difficulty: beginner
tags: [OneDrive, bestandsnaam, SharePoint, synchronisatie]
related: []
status: official
source: Beperkingen en limieten van OneDrive en SharePoint | https://support.microsoft.com/en-us/onedrive/restrictions-and-limitations-in-onedrive-and-sharepoint | official | 2026-12-01
---
## Diagnose

Als één bestand een synchronisatiefout heeft terwijl andere bestanden doorgaan, controleer dan de bestandsnaam en het bestandstype. OneDrive en SharePoint staan bepaalde tekens niet toe en sommige organisaties hanteren aanvullende beperkingen. Een fout kan ook wijzen op een te lang pad.

## Aanpak

1. Open de synchronisatiefoutdetails en noteer bestandsnaam, locatie en melding.
2. Controleer de naam op tekens die niet worden ondersteund, en vergelijk met de huidige SharePoint-beperkingen.
3. Laat de eigenaar een veilige, betekenisvolle naam kiezen en test daarna synchronisatie.
4. Controleer of gedeelde koppelingen of verwijzingen naar de oude naam opnieuw moeten worden gedeeld.

> [!LET OP] Hernoemen kan bestaande links, scripts of verwijzingen in documenten ongeldig maken. Wijzig een gedeeld bestand daarom met de eigenaar.

Escaleer als de naam geldig lijkt of de fout na hernoemen blijft staan.
---
id: onedrive-pad-te-lang-sync
title: "OneDrive-pad is te lang voor synchronisatie"
category: servicedesk
subcategory: OneDrive en SharePoint
description: "Controleer de volledige map- en bestandslocatie als slechts een diep genest bestand niet synchroniseert."
kind: troubleshooting
platform: OneDrive en SharePoint
difficulty: beginner
tags: [OneDrive, bestandspad, synchronisatie, SharePoint]
related: []
status: official
source: SharePoint Online-synchronisatieproblemen oplossen | https://support.microsoft.com/en-us/sharepoint/sync/fix-sharepoint-online-sync-problems | official | 2026-12-01
---
## Diagnose

Een lange mapstructuur kan een bestandssync blokkeren, ook als de bestandsnaam zelf kort is. Controleer de volledige lokale en cloudlocatie. De Microsoft-richtlijn noemt een totale padlengte onder 400 tekens; beleid of toepassing kan aanvullende grenzen hebben.

## Aanpak

1. Vergelijk hetzelfde bestand in SharePoint op het web en in Verkenner.
2. Noteer de volledige mapstructuur zonder gevoelige inhoud in het ticket te kopiëren.
3. Vraag de bibliotheekeigenaar of een map dichter bij de bibliotheekwortel mogelijk is of tussenliggende mappen korter kunnen.
4. Verplaats of hernoem alleen met toestemming; controleer daarna of synchronisatie hervat.

> [!LET OP] Verplaatsen kan links, gedeelde verwijzingen en werkprocessen beïnvloeden. Leg de oude en nieuwe locatie vast en informeer gebruikers die het bestand gebruiken.

Escaleer met de locatie en synchronisatiemelding als het pad binnen de limiet valt.
---
id: onedrive-te-veel-bestanden-sync
title: "OneDrive blijft bestanden verwerken"
category: servicedesk
subcategory: OneDrive en SharePoint
description: "Beoordeel of veel bestanden, een recente bulkactie of één foutbestand de synchronisatie vertraagt."
kind: troubleshooting
platform: OneDrive voor werk of school
difficulty: gemiddeld
tags: [OneDrive, synchronisatie, bestanden, verwerking]
related: []
status: official
source: Beperkingen en limieten van OneDrive en SharePoint | https://support.microsoft.com/en-us/onedrive/restrictions-and-limitations-in-onedrive-and-sharepoint | official | 2026-12-01
---
## Diagnose

Een lange periode met **Verwerken** kan horen bij een grote eerste synchronisatie of een bulkbewerking, maar kan ook vastlopen op een bestand of limiet. Vraag wanneer het begon en of veel bestanden tegelijk zijn toegevoegd. Controleer of er foutmeldingen zijn naast de voortgangsstatus.

## Aanpak

1. Open OneDrive-activiteiten en noteer de laatste gesynchroniseerde items en eventuele foutdetails.
2. Controleer hoeveel bestanden en bibliotheken lokaal worden gesynchroniseerd en of een recente bulkactie plaatsvond.
3. Verminder de scope alleen met toestemming van de gebruiker en beheerder; stop niet abrupt een lopende belangrijke upload.
4. Laat één representatief bestand controleren op naam-, pad- of groottebeperkingen.

> [!LET OP] Uitsluiten van een map op een apparaat verwijdert niet automatisch de cloudbestanden, maar kan de lokale werkweergave veranderen. Leg de gekozen syncscope vast.

Escaleer als er geen voortgang of uitleg is, met tijdstip, aantal betrokken locaties en foutdetails.
---
id: onedrive-reparatie-archief-wijzigingen
title: "OneDrive-synchronisatieherstel en niet-gesynchroniseerde wijzigingen"
category: servicedesk
subcategory: OneDrive en SharePoint
description: "Bereid een synchronisatieherstel voor en bescherm lokale wijzigingen die nog niet naar de cloud zijn verzonden."
kind: procedure
platform: OneDrive voor werk of school
difficulty: gevorderd
tags: [OneDrive, herstellen, synchronisatie, archief]
related: []
status: official
source: Synchronisatieverbindingen herstellen in OneDrive voor werk of school | https://support.microsoft.com/en-us/onedrive/repair-sync-connections-in-onedrive-for-work-or-school | official | 2026-12-01
---
## Voorbereiding

Gebruik herstel pas als normale controles de synchronisatie niet hervatten en de OneDrive-client de optie aanbiedt. Herstel kan bestanden met niet-gesynchroniseerde wijzigingen naar een archiefmap verplaatsen. Die bestanden moeten daarna met de cloudversie worden vergeleken.

## Aanpak

1. Noteer welke mappen synchroniseren en welke lokale wijzigingen nog niet in SharePoint of OneDrive zichtbaar zijn.
2. Maak met toestemming een aparte kopie van kritieke lokale wijzigingen.
3. Lees de melding in de OneDrive-client voordat herstel wordt gestart; bevestig dat voldoende lokale schijfruimte beschikbaar is.
4. Na herstel: controleer de status en vergelijk archiefkopieën met cloudbestanden voordat je iets vervangt.

> [!WAARSCHUWING] Verwijder de archiefmap of overschrijf een cloudbestand niet voordat alle wijzigingen zijn vergeleken. Bij twijfel: stop en escaleer.

Sluit af met bevestiging van gebruiker of eigenaar welke versie leidend is.
---
id: sharepoint-bestand-uitgecheckt
title: "SharePoint-bestand is uitgecheckt of vergrendeld"
category: servicedesk
subcategory: SharePoint-bibliotheken
description: "Controleer wie een document heeft uitgecheckt en onderscheid dat van gewone toegangs- of coauthoringproblemen."
kind: troubleshooting
platform: SharePoint Online
difficulty: gemiddeld
tags: [SharePoint, uitgecheckt, vergrendeld, bibliotheek]
related: []
status: official
source: Bestanden uit- en inchecken in een documentbibliotheek | https://support.microsoft.com/en-us/sharepoint/libraries/check-out-or-check-in-files-in-a-document-library | official | 2026-12-01
---
## Diagnose

Wanneer een document is uitgecheckt, kan alleen de persoon die het heeft uitgecheckt het wijzigen. Controleer of de gebruiker alleen-lezen ziet, of de bibliotheek uitchecken verplicht stelt en wie als uitgecheckte persoon staat vermeld.

## Aanpak

1. Open de bibliotheek en kijk bij de bestandsdetails of **Uitgecheckt door** wordt getoond.
2. Vraag de eigenaar of die persoon de laatste wijzigingen heeft opgeslagen en klaar is om in te checken.
3. De eigenaar kan het bestand via de bibliotheek inchecken nadat de inhoud is opgeslagen.
4. Als de eigenaar onbekend of afwezig is, escaleer naar sitebeheerder; laat die de gevolgen van het terugnemen beoordelen.

> [!WAARSCHUWING] Wijzigingen van een andere gebruiker kunnen verloren gaan wanneer een uitcheck wordt teruggenomen. Controleer de status en volg de siteprocedure voordat beheer ingrijpt.

Klaar als het bestand zichtbaar is voor de bedoelde groep en de juiste versie is bevestigd.
---
id: sharepoint-upload-niet-zichtbaar
title: "SharePoint-upload is voor anderen niet zichtbaar"
category: servicedesk
subcategory: SharePoint-bibliotheken
description: "Controleer of een geüpload document nog is uitgecheckt of verplichte eigenschappen mist."
kind: troubleshooting
platform: SharePoint Online
difficulty: gemiddeld
tags: [SharePoint, upload, zichtbaarheid, check-in]
related: []
status: official
source: Veelgestelde vragen over uit- en inchecken en versies | https://support.microsoft.com/en-us/sharepoint/documents-and-library/top-questions-about-check-out-check-in-and-versions | official | 2026-12-01
---
## Diagnose

Een geüpload bestand kan zichtbaar zijn voor de uploader maar nog niet voor anderen wanneer de bibliotheek uitchecken vereist. Sommige bibliotheken vragen ook verplichte kolomwaarden voordat een document wordt gepubliceerd of ingecheckt. Controleer dus status en eigenschappen voordat je opnieuw uploadt.

## Aanpak

1. Open de bibliotheek vanuit de browser en controleer of het bestand als uitgecheckt staat.
2. Bekijk of de bibliotheek verplichte eigenschappen toont die nog leeg zijn.
3. Laat de uploader de eigenschappen aanvullen, opslaan en het bestand inchecken als dat de goedgekeurde workflow is.
4. Vraag een tweede gebruiker de bibliotheek opnieuw te openen en de zichtbaarheid te testen.

> [!LET OP] Upload hetzelfde bestand niet opnieuw met dezelfde naam voordat de status duidelijk is; dat kan extra versies of kopieën opleveren.

Als het bestand ingecheckt en volledig is maar anderen het niet zien, onderzoek dan rechten en weergavefilters.
---
id: sharepoint-checkout-coauthoring
title: "SharePoint-uitcheckplicht blokkeert samen bewerken"
category: servicedesk
subcategory: SharePoint-bibliotheken
description: "Herken dat verplichte check-out de gelijktijdige bewerking van Office-bestanden verhindert."
kind: troubleshooting
platform: SharePoint Online en Microsoft 365
difficulty: gemiddeld
tags: [SharePoint, coauthoring, check-out, versiebeheer]
related: []
status: official
source: Versiebeheer in lijsten en bibliotheken | https://support.microsoft.com/en-gb/sharepoint/lists/documents-and-library/how-versioning-works-in-lists-and-libraries | official | 2026-12-01
---
## Diagnose

Als collega’s een Office-document niet tegelijk kunnen bewerken, controleer of de bibliotheek uitchecken verplicht stelt. Deze instelling reserveert het document voor één gebruiker en is daarom niet geschikt voor gewone coauthoring. Alleen-lezen kan ook door rechten, een bestaand uitchecken of een oude client komen.

## Aanpak

1. Controleer de bibliotheekinstelling voor verplicht uitchecken en de status van het bestand.
2. Vraag de site-eigenaar welk proces bedoeld is: gezamenlijke livebewerking of formele sequentiële review.
3. Als gezamenlijke bewerking gewenst is, laat de eigenaar het beleid volgens change-procedure beoordelen.
4. Test eerst met een kopie of niet-kritisch document voordat een bibliotheekinstelling wordt gewijzigd.

> [!WAARSCHUWING] Het uitschakelen van verplichte check-out verandert de werkstroom voor de hele bibliotheek. Laat dit uitsluitend door een eigenaar of bevoegde beheerder doen.

Leg de gewenste werkwijze, bibliotheek en testresultaat vast.
---
id: phishingbericht-veilig-melden
title: "Verdachte phishingmail veilig melden"
category: servicedesk
subcategory: E-mailbeveiliging
description: "Begeleid een gebruiker bij het herkennen en rapporteren van een verdachte Outlook-mail zonder interactie met de inhoud."
kind: procedure
platform: Outlook
difficulty: beginner
tags: [phishing, Outlook, e-mailbeveiliging, melden]
related: []
status: official
source: Phishing en verdacht gedrag in Outlook | https://support.microsoft.com/en-us/outlook/mail/phishing-and-suspicious-behavior-in-outlook | official | 2026-12-01
---
## Eerste beoordeling

Een onverwachte urgente vraag om gegevens, betaling, wachtwoord of het openen van een bestand verdient controle. Een bekende naam of afzenderweergave bewijst niet dat het bericht echt is. Laat de gebruiker niet op links klikken, bijlagen openen of antwoorden om de afzender te testen.

## Aanpak

1. Vraag of de gebruiker al heeft geklikt, geantwoord, gegevens ingevoerd of een bestand geopend.
2. Laat het bericht via de daarvoor ingerichte **Rapporteren > Phishing melden**-functie melden; de naam en plek verschillen per Outlook-versie.
3. Volg het interne securityproces als die functie ontbreekt of als interactie al heeft plaatsgevonden.
4. Noteer tijdstip, onderwerp en eventuele handeling; kopieer geen wachtwoorden of gevoelige inhoud naar het ticket.

> [!GEVAAR] Verwijder het enige exemplaar niet voordat security heeft bevestigd dat melding en onderzoek zijn veiliggesteld.

Bij ingevoerde gegevens of geopende bijlage: behandel het als een mogelijk security-incident en escaleer direct.
---
id: nep-supportmelding-remote-access
title: "Nep-supportpop-up of onverwacht verzoek om toegang"
category: servicedesk
subcategory: Veilig gebruikersgedrag
description: "Help gebruikers een verdachte supportmelding of onverwachte oproep veilig af te handelen."
kind: procedure
platform: Windows en browsers
difficulty: beginner
tags: [oplichting, supportfraude, remote access, veiligheid]
related: []
status: official
source: Bescherm uzelf tegen online oplichting en aanvallen | https://support.microsoft.com/en-us/support/protect-yourself-from-online-scams-and-attacks | official | 2026-12-01
---
## Eerste reactie

Een onverwachte melding die een telefoonnummer toont, betaling vraagt of aandringt op externe toegang kan supportfraude zijn. Microsoft waarschuwingsvensters bevatten volgens de bron geen telefoonnummer voor technische hulp. Vraag de gebruiker om geen gegevens te delen, niet te betalen en geen externe sessie te starten.

## Aanpak

1. Laat een onverwachte beller ophangen en een pop-up niet bellen.
2. Als het om een webpagina gaat, sluit de browser; gebruik geen contactgegevens uit de melding.
3. Als externe toegang of gegevens al zijn gedeeld, laat de gebruiker dit direct melden via het interne securitykanaal.
4. Noteer welke app is geïnstalleerd of welke toegang is gegeven, zonder onbekende software verder te openen.

> [!WAARSCHUWING] Verwijder geen mogelijk bewijs en voer geen opschoonstappen uit voordat security advies geeft.

Neem contact op via het bekende servicedesknummer of portaal dat de organisatie zelf heeft gepubliceerd.
---
id: werkaccount-ongewone-aanmelding
title: "Ongewone aanmelding van werkaccount controleren"
category: servicedesk
subcategory: Accountbeveiliging
description: "Help een gebruiker een verdachte werkaccountaanmelding onderzoeken zonder een melding op basis van locatie alleen als bewijs te zien."
kind: troubleshooting
platform: Microsoft Entra werk- of schoolaccount
difficulty: gemiddeld
tags: [aanmelding, accountbeveiliging, Microsoft Entra, werkaccount]
related: []
status: official
source: Aanmeldactiviteit voor een werk- of schoolaccount bekijken | https://support.microsoft.com/en-gb/accounts-billing/work-school/view-your-work-or-school-account-sign-in-activity-from-my-sign-ins | official | 2026-12-01
---
## Diagnose

Een onbekende locatie kan een onnauwkeurige IP-geolocatie zijn, vooral bij mobiele verbindingen. Beoordeel daarom ook browser, besturingssysteem, app, tijd en of de gebruiker zelf een nieuwe client of reis gebruikte. Een geslaagde aanmelding die de gebruiker niet herkent vraagt wel directe opvolging.

## Aanpak

1. Laat de gebruiker via de organisatieportal **Recente activiteit** openen en verdachte items beoordelen.
2. Noteer tijd, app, succes of mislukking en welke kenmerken niet worden herkend.
3. Volg bij een niet-herkende succesvolle aanmelding het incidentproces en laat de gebruiker beveiligingsgegevens controleren.
4. Escaleer aan beheer of security; laat de servicedesk geen sessies of toegangsregels op eigen initiatief verwijderen.

> [!WAARSCHUWING] Deel geen verificatiecodes en keur geen aanmeldverzoek goed dat de gebruiker niet zelf heeft gestart.

Leg vast welke signalen de gebruiker heeft bevestigd en welke nog onzeker zijn.
---
id: verloren-bedrijfslaptop-eerste-melding
title: "Eerste melding van een verloren bedrijfslaptop"
category: servicedesk
subcategory: Apparatuur en beveiliging
description: "Verzamel de eerste gegevens over een verloren apparaat en activeer de interne beveiligings- en assetprocedure."
kind: procedure
platform: Organisatieapparatuur
difficulty: gemiddeld
tags: [laptop, verlies, diefstal, incident]
related: []
status: general
source: Federal Government Cybersecurity Incident and Vulnerability Response Playbooks | https://www.cisa.gov/sites/default/files/2024-08/Federal_Government_Cybersecurity_Incident_and_Vulnerability_Response_Playbooks_508C.pdf | general | 2026-12-01
---
## Eerste intake

Behandel een verloren of gestolen zakelijke laptop als een mogelijk beveiligingsincident, niet alleen als een vervangingsaanvraag. Vraag wanneer en waar het apparaat voor het laatst is gezien, of het vermoedelijk is gestolen en of het onderweg of op een openbare plek is achtergelaten. Verzamel het assetlabel of serienummer als bekend.

## Aanpak

1. Verifieer de identiteit van de melder volgens de organisatieprocedure.
2. Open of koppel het security-incident en de assetregistratie; noteer tijdlijn en apparaatidentificatie.
3. Waarschuw endpoint- en securitybeheer zodat zij beleid voor blokkeren, traceren of wissen beoordelen.
4. Laat de gebruiker geen apparaat zelf wissen of accountinstellingen aanpassen zonder instructie.

> [!WAARSCHUWING] Een wipe kan herstel- of onderzoeksgegevens verwijderen. Bevoegd beheer bepaalt de volgorde op basis van het risico.

Bevestig een meldnummer en het afgesproken vervolgkanaal.
---
id: ransomwarevermoeden-servicedesk-eerste-acties
title: "Eerste acties bij vermoeden van ransomware"
category: servicedesk
subcategory: Security-incidenten
description: "Herken mogelijke ransomware en draag snel over aan security zonder gegevens of bewijsmateriaal te vernietigen."
kind: procedure
platform: Windows en organisatiebestanden
difficulty: gevorderd
tags: [ransomware, malware, security, incident]
related: []
status: official
source: Bescherming van gevoelige gegevens bij ransomware-incidenten | https://www.cisa.gov/sites/default/files/publications/CISA_Fact_Sheet-Protecting_Sensitive_and_Personal_Information_from_Ransomware-Caused_Data_Breaches-508C.pdf | official | 2026-12-01
---
## Herkennen en melden

Mogelijke signalen zijn een losgeldmelding, veel bestanden die tegelijk niet openen of plotselinge bestandsnaamaanpassingen. Behandel één onverwachte melding serieus, maar concludeer niet zonder onderzoek dat ransomware bevestigd is. Vraag de gebruiker niets verder te openen of te hernoemen.

## Eerste acties

1. Open direct een security-incident via het aangewezen noodkanaal.
2. Noteer apparaatgegevens, tijdstip, zichtbare melding en welke bestanden of gebruikers betrokken lijken.
3. Volg de instructie van security over netwerkisolatie; laat de gebruiker niet zelf het apparaat uitschakelen tenzij het incidentplan dat voorschrijft.
4. Bewaar schermafbeelding of melding volgens organisatiebeleid, zonder vertrouwelijke gegevens breed te verspreiden.

> [!GEVAAR] Verwijder bestanden, draai geen herstelsoftware en betaal geen losgeld. Dit kan bewijs vernietigen of de situatie verergeren.

Bevestig dat security de melding heeft ontvangen en blijf beschikbaar voor aanvullende observaties.
---
id: security-incident-eerste-intake-bewijs
title: "Security-incident registreren en bewijs behouden"
category: servicedesk
subcategory: Security-incidenten
description: "Leg een eerste securitymelding feitelijk vast met tijdlijn en bron zonder het onderzoek of bewijs te veranderen."
kind: procedure
platform: Organisatie-IT
difficulty: gemiddeld
tags: [security, incident, bewijs, intake]
related: []
status: official
source: Cybersecurity Incident and Vulnerability Response Playbooks | https://www.cisa.gov/sites/default/files/2024-08/Federal_Government_Cybersecurity_Incident_and_Vulnerability_Response_Playbooks_508C.pdf | official | 2026-12-01
---
## Intake

Registreer wat de melder heeft gezien, niet een onbewezen oorzaak. Noteer tijdzone, tijdstip, apparaat of account, betrokken dienst, eerste waarneming en al uitgevoerde handelingen. Scheid door de gebruiker gemelde feiten van conclusies van de servicedesk.

## Overdracht

1. Koppel screenshots, bericht-ID's of logbestanden alleen via het goedgekeurde beveiligde kanaal.
2. Houd bij wie gegevens heeft aangeleverd en wanneer; wijzig het origineel niet.
3. Beperk tickettoegang tot personen die het incident moeten behandelen.
4. Escaleer volgens de incidentprocedure en vermeld impact, reikwijdte en onzekerheden.

> [!WAARSCHUWING] Zet geen wachtwoorden, MFA-codes of onnodige persoonsgegevens in het ticket. Verwijder of bewerk bewijs niet op eigen initiatief.

Controleer dat de ontvanger van de escalatie het incident heeft bevestigd en de vervolgstap heeft toegewezen.
---
id: major-incident-gebruikersupdates
title: "Gebruikersupdates tijdens een groot incident"
category: servicedesk
subcategory: Incidentcommunicatie
description: "Geef tijdens een brede storing korte, feitelijke updates met impact en een afgesproken moment voor vervolg."
kind: template
platform: IT-servicedesk
difficulty: gemiddeld
tags: [major incident, communicatie, gebruikers, storing]
related: []
status: general
source: Incidentcommunicatie: werkwijzen en kanalen | https://www.atlassian.com/incident-management/incident-communication | general | 2026-12-01
---
## Updateformat

Een goede update zegt wat gebruikers merken, welke dienst of groep is geraakt, wat het team doet en wanneer de volgende update volgt. Vermeld geen oorzaak of hersteltijd als die nog niet bevestigd is. Eén centrale boodschap voorkomt dat medewerkers verschillende versies doorsturen.

## Korte template

> We onderzoeken momenteel een storing met **[dienst]**. Gebruikers kunnen **[concreet effect]** ervaren. Het incidentteam werkt aan herstel. De oorzaak en hersteltijd zijn nog niet bevestigd. We geven de volgende update via **[kanaal]** om **[tijd]**.

1. Laat impact en doelgroep controleren door de incidentleider.
2. Publiceer via het goedgekeurde statuskanaal en vermeld het incidentnummer.
3. Werk de boodschap bij wanneer status, impact of workaround verandert.

> [!LET OP] Een volgende update belooft nieuwe informatie, niet noodzakelijk herstel. Stem frequentie af op incidentbeleid.

Sluit communicatie pas af nadat herstel en vervolgmonitoring door de incidentleider zijn bevestigd.
