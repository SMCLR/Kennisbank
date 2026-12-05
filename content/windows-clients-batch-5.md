---
id: windows-quick-assist-veilig-gebruiken
title: Quick Assist veilig gebruiken voor ondersteuning op afstand
category: windows
subcategory: Ondersteuning
description: Help een gebruiker via Quick Assist met expliciete toestemming en controle over meekijken en overnemen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Quick Assist, remote support]
tags: [quick-assist, hulp-op-afstand, toestemming]
related: [remote-desktop-inschakelen-gebruiken, oplossing-documenteren-escaleren]
status: official
source: Solve PC problems remotely using Quick Assist — Microsoft Support | https://support.microsoft.com/en-gb/windows/apps/solve-pc-problems-remotely-using-quick-assist | official | 2026-12-01
---

Quick Assist maakt een externe ondersteuningssessie mogelijk waarin een helper het scherm kan bekijken en, na aparte toestemming, de pc kan bedienen. Gebruik het alleen binnen het goedgekeurde supportproces en met iemand wiens identiteit de gebruiker heeft bevestigd.

## Sessie starten

1. Bevestig het ticket, de gebruiker en het doel van de sessie via een bekend organisatiekanaal.
2. Open Quick Assist vanuit Start of installeer het via Microsoft Store als het ontbreekt en organisatiebeleid dat toestaat.
3. De helper kiest **Iemand helpen** en deelt de tijdelijke code via het goedgekeurde kanaal.
4. De gebruiker voert de code zelf in en kiest of het scherm wordt gedeeld. De helper vraagt afzonderlijk om bediening wanneer dat nodig is; de gebruiker mag weigeren of de bediening intrekken.
5. Leg uit welke handelingen worden uitgevoerd en vraag toestemming voordat gegevens worden geopend, instellingen aangepast of bestanden verplaatst.
6. Beëindig de sessie met **Verlaten** en noteer uitgevoerde acties en resultaat in het ticket.

## Veiligheidsregels

Vraag nooit om een Quick Assist-code als de gebruiker geen supportverzoek heeft gestart. Deel geen wachtwoorden, MFA-codes of herstelcodes in chat. Stop de sessie bij onverwachte prompts, onbekende processen of wanneer de gebruiker de identiteit van de helper niet kan verifiëren.

> [!WAARSCHUWING] Een code alleen bewijst niet wie de helper is. Microsoft waarschuwt voor technische-supportfraude: de gebruiker moet de sessie zelf hebben aangevraagd en de helper via een vertrouwd kanaal controleren.

***

---
id: windows-proxy-instellingen-diagnose
title: Proxy-instellingen in Windows controleren bij webproblemen
category: windows
subcategory: Netwerk
description: Controleer automatische, script- en handmatige proxy-instellingen zonder organisatieconfiguratie te overschrijven.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [proxy, Windows]
tags: [proxy, webtoegang, netwerk]
related: [windows-vpn-client-problemen-diagnose, dns-werkt-niet-diagnosepad, geen-internet-diagnosepad]
status: official
source: Use a proxy server in Windows — Microsoft Support | https://support.microsoft.com/en-us/windows/experience/connectivity-networking/use-a-proxy-server-in-windows | official | 2026-12-01
---

Een proxy kan automatisch worden ontdekt, via een setupscript worden ingesteld of handmatig zijn geconfigureerd. Een foutieve proxy kan websites blokkeren terwijl algemene netwerkverbinding nog werkt. Op beheerde apparaten kunnen deze instellingen door organisatiebeleid worden afgedwongen.

## Controlepad

1. Bepaal of alle websites falen of alleen een specifieke bestemming of toepassing.
2. Open **Instellingen > Netwerk en internet > Proxy** en noteer de status van automatische detectie, setupscript en handmatige proxy. Wijzig nog niets.
3. Controleer of de gebruiker via VPN werkt; Windows kan afzonderlijke proxyinstellingen voor een VPN-profiel tonen.
4. Vraag de netwerkbeheerder of het scriptadres en proxy-endpoint actueel zijn. Deel het volledige adres niet buiten de organisatie als het interne namen bevat.
5. Vergelijk met een werkend apparaat met hetzelfde netwerk, VPN- en beheersprofiel.
6. Pas instellingen alleen aan na bevestiging van de netwerkbeheerder. Een uitzondering voor lokale adressen kan beleidsmatig gewenst zijn; kopieer geen uitzonderinglijst van een ander apparaat.

## Escalatiegegevens

Noteer foutmelding, doelwebsite, tijdstip, netwerktype, VPN-status, proxyconfiguratiecategorie en of een browser of meerdere apps zijn getroffen. Deel geen PAC-script of interne endpointgegevens onnodig.

> [!LET OP] Zet een organisatieproxy niet uit als snelle test. Dit kan toegang verliezen, beleid omzeilen of de oorzaak verhullen.

***

---
id: windows-toetsenbordindeling-taal-wisselen
title: Windows-toetsenbordindeling en invoertaal beheren
category: windows
subcategory: Taal en invoer
description: Controleer actieve toetsenbordindeling, voeg een benodigde indeling toe of verwijder een ongewenste indeling.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows-invoer, toetsenbord]
tags: [toetsenbord, taal, invoerindeling]
related: [windows-audio-uitvoer-invoer-diagnose]
status: official
source: Manage the language and keyboard/input layout settings in Windows — Microsoft Support | https://support.microsoft.com/en-us/windows/hardware/input-devices/manage-the-language-and-keyboard-input-layout-settings-in-windows | official | 2026-12-01
---

Wanneer toetsen niet de verwachte tekens opleveren, staat soms een andere invoerindeling actief dan de fysieke toetsenbordindeling. De Windows-weergavetaal en de invoerindeling zijn aparte keuzes.

## Actieve indeling controleren

1. Kijk naar het taal-/invoerpictogram in het systeemvak om te zien welke indeling actief is.
2. Gebruik **Windows-toets + spatiebalk** om door geïnstalleerde indelingen te wisselen. Controleer daarna met een onschadelijk tekstveld of de verwachte tekens verschijnen.
3. Om een indeling toe te voegen, open **Instellingen > Tijd en taal > Taal en regio**, kies de relevante taal en voeg via **Taalopties > Toetsenborden** de gewenste indeling toe.
4. Verwijder alleen een indeling die aantoonbaar niet nodig is. Controleer eerst of een andere geïnstalleerde taal dezelfde indeling niet bevat.
5. Als de indeling steeds terugschakelt, noteer dan of het probleem alleen in één app, na aanmelden of na een beleidssynchronisatie voorkomt.

## Escalatie

Verzamel Windows-versie, huidige weergavetaal, beschikbare indelingen, actieve indeling en voorbeelden van verkeerd ingevoerde tekens. Deel geen wachtwoorden of gevoelige invoer als voorbeeld.

> [!INFO] Een taalpakket hoeft niet altijd geïnstalleerd te zijn om een toetsenbordindeling toe te voegen. Volg de beschikbare indelingen in Windows en het organisatiebeleid.

***

---
id: windows-focus-niet-storen-meldingen
title: Focus en Niet storen beheren wanneer meldingen ontbreken
category: windows
subcategory: Gebruikersinstellingen
description: Onderzoek of Windows Focus, Niet storen of app-meldingsinstellingen zichtbare waarschuwingen onderdrukken.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows-meldingen, Focus]
tags: [focus, niet-storen, meldingen]
related: [windows-audio-uitvoer-invoer-diagnose, microsoft-teams-audio-video-diagnosepad]
status: official
source: Focus: Stay on Task Without Distractions in Windows — Microsoft Support | https://support.microsoft.com/en-us/windows/experience/focus-stay-on-task-without-distractions-in-windows | official | 2026-12-01
---

Als meldingen niet zichtbaar zijn, kan Windows Focus of **Niet storen** actief zijn. Controleer dit voordat je een app opnieuw installeert of instellingen van de meldingsbron wijzigt.

## Controleren

1. Open het meldingencentrum en kijk of Niet storen actief is.
2. Open **Instellingen > Systeem > Meldingen** en controleer algemene meldingen, app-specifieke meldingen en automatische regels.
3. Open **Instellingen > Systeem > Focus** en controleer of een actieve focussessie meldingen onderdrukt.
4. Controleer of de melding alleen ontbreekt tijdens een bepaalde tijd, presentatie, volledig-scherm-app of spel. Automatische regels kunnen focus activeren.
5. Controleer in de betrokken app of meldingen daar zijn ingeschakeld en of de juiste account of werkruimte actief is.
6. Schakel een regel alleen tijdelijk uit wanneer de gebruiker dit wil en organisatiebeleid dit toestaat. Test daarna de melding en herstel de gewenste instelling.

## Gebruikersimpact

Leg uit dat gemiste meldingen mogelijk in het meldingencentrum staan. Controleer bij kritieke communicatie ook de oorspronkelijke app of dienst; meldingsweergave is geen bewijs dat een bericht niet is aangekomen.

> [!LET OP] Een focussessie kan Niet storen automatisch aanzetten. Controleer ook bestaande schema's voordat je het apparaat of de app herconfigureert.

***

---
id: windows-werk-schoolaccount-apparaatrelatie
title: Werk- of schoolaccount in Windows beoordelen vóór ontkoppelen
category: windows
subcategory: Accounts en apparaatbeheer
description: Onderscheid accountgebruik in één app van accountregistratie of apparaatbeheer voordat een werkaccount wordt verwijderd.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Entra ID, apparaatbeheer]
tags: [werkaccount, schoolaccount, apparaatregistratie]
related: [entra-id-gebruikers-groepen-graph, intune-apparaatbeheer-concept, aanmelden-domeinverbinding-diagnosepad]
status: official
source: Add Your Work or School Account to a Windows Device — Microsoft Support | https://support.microsoft.com/en-us/windows/security/identity-signin/add-your-work-or-school-account-to-a-windows-device | official | 2026-12-01
---

Een organisatieaccount kan alleen in een app zijn aangemeld of ook aan Windows zijn toegevoegd en het apparaat registreren/beheren. Dat verschil is belangrijk: **Verbinding verbreken** kan organisatieaanmelding, toegang of apparaatbeheer beïnvloeden.

## Eerst vaststellen

1. Noteer welke app de gebruiker probeert te gebruiken en de foutmelding.
2. Open **Instellingen > Accounts > Toegang tot werk of school** en bekijk of het account daar staat. Verwijder het account niet tijdens de diagnose.
3. Vraag of de gebruiker bij eerdere aanmelding koos voor alleen aanmelden in de app of voor gebruik van het account in alle apps. Dit kan de apparaatrelatie beïnvloeden.
4. Controleer via de bevoegde beheerder of het apparaat geregistreerd, beheerd of compliant is en of toegang afhankelijk is van die status.
5. Als alleen één app faalt, onderzoek eerst die app en accountstatus in plaats van het volledige apparaataccount te ontkoppelen.

## Ontkoppelen alleen na akkoord

Laat de endpoint- of identitybeheerder bevestigen dat ontkoppelen is toegestaan, dat er een lokale beheerroute beschikbaar blijft en dat de gebruiker opnieuw kan aanmelden of inschrijven. Documenteer eigenaar, impact en herregistratiestappen.

> [!WAARSCHUWING] Gebruik **Verbinding verbreken** niet als algemene aanmeldreset. Op beheerde apparaten kan ontkoppeling de toegang tot werkbronnen of beheerstatus verbreken.

***

---
id: windows-standaardapps-bestandstype-aanpassen
title: Standaardapp voor bestandstype of linktype wijzigen
category: windows
subcategory: Gebruikersinstellingen
description: Stel via Windows-instellingen een standaardapp in voor een specifiek bestandstype of protocol.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows-apps, bestandsassociaties]
tags: [standaardapp, bestandsassociatie, protocol]
related: [windows-oude-app-compatibiliteit-diagnose, windows-winget-apps-veilig-beheren]
status: official
source: Change Default Apps in Windows — Microsoft Support | https://support.microsoft.com/en-us/windows/apps/change-default-apps-in-windows | official | 2026-12-01
---

Windows bepaalt met standaardapps welke toepassing een bestandstype of linkprotocol opent. Als een document of link in de verkeerde app opent, wijzig dan de specifieke associatie en controleer of de gewenste toepassing geïnstalleerd en toegestaan is.

## Standaard instellen

1. Open **Instellingen > Apps > Standaard-apps**.
2. Zoek de bestandsextensie, bijvoorbeeld `.pdf`, of het protocol dat bij de link hoort.
3. Selecteer de huidige app en kies een geïnstalleerde toepassing uit de lijst.
4. Als je in plaats daarvan een app selecteert, controleer welke bestandstypen of protocollen die app kan openen en pas alleen de bedoelde koppelingen aan.
5. Test met een niet-gevoelig bestand of link en controleer dat andere bestandstypen hun bestaande standaard behouden.

## Als de gewenste app ontbreekt

Controleer via de softwarecatalogus of leverancier of de app beschikbaar is en of installatie door organisatiebeleid wordt toegestaan. Herinstalleer de app niet voordat is vastgesteld dat de associatie niet alleen ontbreekt of door beleid wordt beheerd.

> [!INFO] Een bestandstype-associatie en de standaardapp voor een heel programma zijn niet hetzelfde besluit. Wijzig alleen wat de gebruiker nodig heeft.

***

---
id: windows-app-repareren-resetten-keuze
title: Windows-app repareren of resetten met behoud van gegevens
category: windows
subcategory: Applicatiebeheer
description: Kies tussen Repareren en Opnieuw instellen op basis van app-type, gegevensrisico en goedgekeurde herstelprocedure.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Windows-apps, appherstel]
tags: [app-repareren, reset, applicatie]
related: [windows-oude-app-compatibiliteit-diagnose, msiexec-silent-install-software-uitrol]
status: official
source: Repair apps and programs in Windows — Microsoft Support | https://support.microsoft.com/en-us/windows/apps/repair-apps-and-programs-in-windows | official | 2026-12-01
---

Windows biedt voor sommige apps via **Geavanceerde opties** een herstel- of resetactie. De opties verschillen per app. **Opnieuw instellen** kan appgegevens verwijderen; controleer daarom eerst of instellingen, lokale gegevens of aanmeldstatus verloren kunnen gaan.

## Veilige volgorde

1. Noteer appnaam, uitgever, versie, foutmelding en of andere gebruikers hetzelfde probleem hebben.
2. Controleer of de app gegevens lokaal bewaart en of die gesynchroniseerd of geback-upt zijn.
3. Open **Instellingen > Apps > Geïnstalleerde apps**, selecteer de app en kies **Geavanceerde opties** als dit wordt aangeboden.
4. Gebruik eerst **Beëindigen** of **Herstellen** wanneer die opties beschikbaar zijn en passend bij het probleem. Test de app opnieuw.
5. Overweeg **Opnieuw instellen** pas na toestemming van de gebruiker en na uitleg over mogelijk dataverlies. Noteer hoe de app opnieuw wordt aangemeld of geconfigureerd.
6. Als de optie ontbreekt, volg het herstelproces van de uitgever of organisatie; niet alle klassieke desktopprogramma's bieden Windows-herstelopties.

## Valideren

Controleer start, aanmelden, instellingen en toegang tot gegevens. Meld ontbrekende opties of terugkerende foutmeldingen aan applicatiebeheer met appversie en tijdstip.

> [!WAARSCHUWING] Reset kan appgegevens wissen en de app naar een beginsituatie terugbrengen. Voer die stap niet uit voordat gegevensimpact en herstelmogelijkheid zijn beoordeeld.

***

---
id: windows-klembordgeschiedenis-privacy
title: Klembordgeschiedenis en synchronisatie beheren
category: windows
subcategory: Gebruikersinstellingen
description: Gebruik klembordgeschiedenis en synchronisatie bewust en verwijder gevoelige gekopieerde inhoud wanneer nodig.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows Clipboard]
tags: [klembord, geschiedenis, privacy]
related: [data-classificatie-retentieplan, avg-gdpr-privacy-voor-it-beheer]
status: official
source: Using the clipboard — Microsoft Support | https://support.microsoft.com/en-us/windows/apps/using-the-clipboard | official | 2026-12-01
---

Met **Windows-toets + V** open je de klembordgeschiedenis nadat die is ingeschakeld. Windows kan items bewaren en optioneel synchroniseren met andere apparaten. Daardoor kunnen gekopieerde teksten buiten de oorspronkelijke toepassing terugkomen.

## Gebruik en wissen

1. Druk **Windows-toets + V** en schakel geschiedenis alleen in als de gebruiker dit nodig heeft.
2. Controleer **Instellingen > Systeem > Klembord** om te zien of synchronisatie tussen apparaten is ingeschakeld.
3. Zet synchronisatie niet aan op gedeelde of onbeheerde apparaten zonder beoordeling van organisatiebeleid en gegevensclassificatie.
4. Verwijder een specifiek item via het menu bij dat item of kies **Alles wissen** voor lokale geschiedenis.
5. Houd er rekening mee dat vastgezette items bij wissen kunnen blijven bestaan; controleer en verwijder die afzonderlijk.

## Support en privacy

Vraag gebruikers geen wachtwoorden, tokens, persoonsgegevens of geheime sleutels te kopiëren naar een klembord dat tussen apparaten synchroniseert. Als gevoelige tekst is gekopieerd, verwijder die uit de geschiedenis en volg bij daadwerkelijke blootstelling het incidentproces.

> [!LET OP] Wissen van de klembordgeschiedenis verwijdert geen kopieën die al in een document, bericht, browser of andere toepassing zijn geplakt.

***

---
id: windows-nearby-sharing-bestanden-diagnose
title: Bestanden delen met Nearby Sharing op Windows onderzoeken
category: windows
subcategory: Bestandsdeling
description: Controleer zichtbaarheid, netwerk, Bluetooth en accountinstellingen wanneer Nearby Sharing geen apparaat vindt.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Nearby Sharing, Bluetooth, Wi-Fi]
tags: [nearby-sharing, bestanden-delen, bluetooth]
related: [windows-bluetooth-koppeling-diagnose, windows-netsh-wlan-interface, netwerkshares-net-use-smbshare]
status: official
source: Fix problems with nearby sharing in Windows — Microsoft Support | https://support.microsoft.com/en-au/windows/experience/connectivity-networking/fix-problems-with-nearby-sharing-in-windows | official | 2026-12-01
---

Nearby Sharing deelt bestanden of links tussen nabije Windows-pc's. De functie gebruikt Bluetooth of Wi-Fi en de zichtbaarheid hangt af van de gekozen deeloptie en apparaatconfiguratie.

## Diagnosevolgorde

1. Controleer op beide apparaten dat Nearby Sharing is ingeschakeld via **Instellingen > Systeem > Nearby Sharing**.
2. Controleer of de verzender **Mijn apparaten** of **Iedereen in de buurt** gebruikt en of dat past bij de betrokken gebruiker.
3. Bij **Mijn apparaten** moeten apparaten de juiste accountrelatie hebben; controleer dit zonder accounts te ontkoppelen.
4. Controleer Bluetooth en Wi-Fi op beide apparaten, de afstand en of netwerkdetectie vereist is voor de gekozen transportmethode.
5. Controleer meldingen op het ontvangende apparaat. Focus/Niet storen kan een melding onderdrukken, terwijl de deelverzoekmelding in het meldingencentrum staat.
6. Test een klein, niet-gevoelig bestand. Noteer of de fout optreedt bij ontdekken, accepteren of verzenden.

## Beveiliging

Gebruik de zichtbaarheid die past bij het netwerk en de gevoeligheid van het bestand. Schakel firewall of antivirus niet uit om Nearby Sharing te testen. Deel bedrijfsgegevens alleen als de functie en overdracht binnen het organisatiebeleid vallen.

> [!LET OP] Microsofts actuele documentatie vermeldt versiegebonden vereisten en transportgedrag. Controleer die details voor de specifieke Windows-build; ga er niet vanuit dat iedere functie op elke versie hetzelfde werkt.

***

---
id: windows-bestandsextensies-en-verborgen-items
title: Bestandsextensies en verborgen bestanden zichtbaar maken
category: windows
subcategory: Bestandsbeheer
description: Toon bestandsextensies of verborgen items in Verkenner om bestandstype en locatie veilig te controleren.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [File Explorer, Windows]
tags: [verkenner, bestandsextensie, verborgen-bestanden]
related: [robocopy-bestanden-kopieren, ntfs-rechten-icacls]
status: official
source: Common file name extensions in Windows — Microsoft Support | https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/common-file-name-extensions-in-windows | official | 2026-12-01
---

Een bestandsextensie zoals `.pdf`, `.docx` of `.exe` helpt bestandstypen herkennen. Windows kan extensies standaard verbergen, wat verwarring kan geven als twee bestanden dezelfde naam lijken te hebben. Verborgen bestanden zijn niet automatisch tijdelijk of veilig om te verwijderen.

## Extensies tonen

1. Open Verkenner.
2. Kies **Beeld > Weergeven > Bestandsnaamextensies** (de exacte menunaam kan per Windows-build verschillen).
3. Controleer de volledige naam voordat je een bestand opent, hernoemt of deelt.

## Verborgen items bekijken

Gebruik **Beeld > Weergeven > Verborgen items** alleen om een specifieke map of diagnose te onderzoeken. Verwijder of verplaats verborgen systeembestanden niet zonder te weten welk onderdeel ze gebruikt.

## Veiligheid

Een extensie is geen betrouwbare beoordeling van de inhoud of herkomst. Open onverwachte uitvoerbare bestanden niet alleen omdat de naam op een document lijkt. Gebruik het organisatieproces voor verdachte bijlagen en malwaremeldingen.

> [!TIP] Vraag bij support een screenshot van de volledige bestandsnaam of locatie, maar laat gevoelige bestandsinhoud weg.

***

---
id: windows-scherm-vergrendeling-automatisch
title: Windows automatisch vergrendelen bij afwezigheid
category: windows
subcategory: Beveiliging
description: Controleer handmatige en automatische schermvergrendeling zonder organisatiebeleid te overschrijven.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows-aanmelden, schermvergrendeling]
tags: [schermvergrendeling, beveiliging, afwezigheid]
related: [windows-lokaal-wachtwoordbeleid-net-accounts, windows-hello-pin-herstel]
status: official
source: Securing your device — Microsoft Support | https://support.microsoft.com/en-gb/windows/security/securing-your-device | official | 2026-12-01
---

Vergrendel het apparaat wanneer je wegloopt. Op Windows kun je dit handmatig doen met **Windows-toets + L**. Automatisch vergrendelen kan daarnaast worden ingesteld of door organisatiebeleid worden afgedwongen.

## Controleren

1. Test handmatige vergrendeling en bevestig dat terugkeer een toegestane aanmeldmethode vereist.
2. Controleer in **Instellingen > Accounts > Aanmeldingsopties** beschikbare aanwezigheid- en vergrendelopties.
3. Controleer schermbeveiliging en slaap-/scherm-time-outs als het apparaat niet automatisch vergrendelt zoals verwacht.
4. Op een beheerd apparaat laat je de endpointbeheerder controleren of beleid een inactivity limit of andere lock-eis instelt.
5. Test op een representatieve werkplek en bevestig dat ingestelde time-outs geen onbedoelde verstoring van presentaties, kioskgebruik of operationele taken veroorzaken.

## Beveiligingsafweging

Gebruik geen registry-aanpassing of willekeurige scripts om lockbeleid te omzeilen. Als een bedrijfsproces een langere time-out vraagt, laat de eigenaar het risico en de beleidsuitzondering formeel beoordelen.

> [!LET OP] Het uitschakelen van schermvergrendeling op een werkapparaat kan organisatiebeleid of beveiligingsvereisten schenden. Vraag de beheerder om de effectieve instelling te bevestigen.

***

---
id: windows-device-manager-hardware-id-onderzoek
title: Onbekend apparaat in Apparaatbeheer identificeren met hardware-ID
category: windows
subcategory: Drivers en hardware
description: Verzamel een hardware-ID en statuscode van een onbekend apparaat voordat je een driver bijwerkt of installeert.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Device Manager, hardware-ID]
tags: [apparaatbeheer, hardware-id, driver]
related: [systeeminformatie-drivers, windows-externe-monitor-dock-diagnose, windows-update-hotfix-wusa]
status: official
source: Hardware ID — Microsoft Learn | https://learn.microsoft.com/en-us/windows-hardware/drivers/install/hardware-ids | official | 2026-12-01
---

Een hardware-ID identificeert een apparaat en helpt Windows een passend driverpakket te vinden. Gebruik de ID om het apparaat te identificeren voordat je een driver downloadt; installeer geen driver op basis van alleen een generieke apparaatnaam.

## Gegevens verzamelen

1. Open **Apparaatbeheer** en zoek het apparaat met een waarschuwingspictogram of onbekende naam.
2. Open **Eigenschappen** en noteer op het tabblad **Algemeen** de apparaatstatus en eventuele foutcode.
3. Open **Details**, kies **Hardware-id's** en kopieer de bovenste ID naar het supportticket.
4. Noteer ook apparaatcategorie, Windows-build, computerfabrikant/model en recente hardware- of Windows-wijzigingen.
5. Controleer via Windows Update of het supportkanaal van de computerfabrikant of een driver beschikbaar is die bij het model past.

## Driverveiligheid

Een hardware-ID helpt matchen, maar bewijst niet dat een willekeurig gevonden driverpakket betrouwbaar is. Gebruik officiële fabrikant- of Microsoft-kanalen en volg het organisatiebeleid. Maak geen driverwijziging op productieapparatuur zonder herstelplan als het apparaat cruciaal is.

> [!WAARSCHUWING] Vermijd generieke driverwebsites en onbekende installatietools. Een verkeerd driverpakket kan functionaliteit of stabiliteit verslechteren.

