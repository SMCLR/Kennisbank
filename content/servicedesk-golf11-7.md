---
id: printtegoed-printquota-onderwijs
title: Printtegoed en printquota bij studenten en medewerkers afhandelen
category: servicedesk
subcategory: printen
description: Beschrijft hoe de servicedesk vragen over printtegoed, opwaarderen en geweigerde printopdrachten afhandelt.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Printbeheer, Printserver, PowerShell]
tags: [printen, printtegoed, quota, opwaarderen, printserver, geweigerde opdracht]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers die op school of kantoor printen met een tegoed of quota melden vaak dat een opdracht niet uitkomt. Met dit stappenplan bepaal je snel of het gaat om een leeg tegoed, een geblokkeerde opdracht of een storing van de printer zelf.

## Wat je eerst vraagt

| Vraag | Waarom |
| --- | --- |
| Welke printer en welke wachtrij heb je gekozen? | Zwart-wit en kleur kunnen een ander tarief hebben |
| Krijg je een melding of gebeurt er niets? | Een melding over saldo wijst op tegoed, geen melding op wachtrij of netwerk |
| Hoeveel pagina's en welk papierformaat? | A3 of dubbelzijdig kost vaak meer tegoed |
| Wanneer is het tegoed voor het laatst opgewaardeerd? | Opwaarderingen kunnen vertraging hebben |

## Stappenplan

1. Controleer het saldo in het printsysteem van de organisatie (portaal of beheerconsole van de printoplossing). Noteer saldo en datum van de laatste transactie.
2. Staat het saldo op nul of lager dan de opdracht kost, verwijs de gebruiker naar de opwaardeermogelijkheid. Voeg zelf geen tegoed toe zonder dat beleid of betaling dit dekt.
3. Is het saldo voldoende, kijk dan of de opdracht in de wachtrij van de printserver staat.

```powershell
Get-PrintJob -ComputerName <printserver> -PrinterName <printernaam> |
    Select-Object Id, DocumentName, UserName, JobStatus
```

4. Staat de opdracht op een foutstatus, laat de gebruiker de opdracht verwijderen en opnieuw versturen. Controleer ook of de printer zelf online is.

```powershell
Get-Printer -ComputerName <printserver> -Name <printernaam> | Select-Object Name, PrinterStatus
```

5. Wordt de opdracht geweigerd door een quotaregel (bijvoorbeeld maximaal aantal pagina's per periode), leg dan het beleid uit en escaleer alleen een uitzondering via de beheerder van het printsysteem.

## Wat je niet doet

- Geen tegoed schenken of quota omzeilen zonder toestemming van de beheerder.
- Geen gebruikerswachtwoorden vragen om opdrachten namens de gebruiker te printen.

## Controle achteraf

- De gebruiker heeft de opdracht daadwerkelijk ontvangen.
- Het ticket noemt saldo, printernaam en de oorzaak (tegoed, wachtrij of printerstoring).
- Terugkerende meldingen over dezelfde printer zijn als storing aan de printerbeheerder doorgegeven.

---
id: hardware-garantie-rma-leverancier
title: Hardwaregarantie en reparatie aanvragen bij Dell, HP of Lenovo
category: servicedesk
subcategory: hardware
description: Legt uit hoe je de garantiestatus opzoekt en een reparatie of onderdeel aanvraagt bij de fabrikant.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Dell, HP, Lenovo, PowerShell]
tags: [garantie, rma, servicetag, serienummer, reparatie, leverancier]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Lenovo | https://www.lenovo.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een defect apparaat bepaal je eerst of het nog onder garantie valt en vraag je daarna een reparatie of onderdeel aan. Je hebt hiervoor het serienummer nodig en bewijs dat het defect geen gebruikersschade is.

## Serienummer en model opzoeken

```powershell
Get-CimInstance Win32_BIOS | Select-Object SerialNumber
Get-CimInstance Win32_ComputerSystemProduct | Select-Object Vendor, Name, IdentifyingNumber
```

| Merk | Wat je zoekt | Waar je het vindt |
| --- | --- | --- |
| Dell | Service Tag | Sticker onderaan, of het serienummer uit de BIOS |
| HP | Serienummer en productnummer | Sticker of label, productnummer staat er vaak naast |
| Lenovo | Serienummer en machinetype | Sticker onderaan, het machinetype staat in het veld Name |

Werkt het apparaat niet meer, lees dan de sticker af of gebruik de gegevens uit het assetbeheer.

## Stappenplan

1. Zoek het serienummer in de garantiecontrole op de supportsite van de fabrikant. Noteer einddatum en type garantie (basis of uitgebreid).
2. Voer eerst de ingebouwde hardwarediagnose uit en bewaar de foutcode of het testresultaat.
3. Controleer of er schade zichtbaar is. Vloeistof- of valschade valt vaak niet onder basisgarantie.
4. Open bij de fabrikant een supportaanvraag met serienummer, klachtomschrijving, diagnoseresultaat en afleveradres.
5. Volg de instructie van de fabrikant: onderdeel per post, monteur op locatie of inzending van het apparaat.
6. Maak voor inzending een back-up of controleer of de schijf versleuteld is. Verwijder geen gegevens zonder afspraak met de eigenaar.

## Vastleggen in het ticket

- Serienummer, model, einddatum garantie.
- Nummer van de aanvraag bij de fabrikant.
- Verwachte doorlooptijd en vervangend apparaat voor de gebruiker.

## Controle achteraf

- Het apparaat of onderdeel is teruggekomen en getest door de gebruiker.
- Het assetbeheer vermeldt de reparatie en eventueel een gewijzigd serienummer of onderdeel.
- Het ticket noemt de aanvraag bij de fabrikant en is gesloten.

---
id: laptop-vloeistof-valschade-eerste-acties
title: Laptop met vloeistof- of valschade: eerste acties en melding
category: servicedesk
subcategory: hardware
description: Geeft de directe handelingen en registratiestappen bij fysieke schade aan een laptop.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Laptop, Hardware, Assetbeheer]
tags: [vloeistofschade, valschade, laptop, schademelding, incident, gegevensbehoud]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Lenovo | https://www.lenovo.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een laptop met gemorste vloeistof of een val telt de eerste tien minuten. Met deze stappen beperk je de schade, bescherm je gegevens en leg je de melding goed vast voor garantie en verzekering.

## Eerste acties bij vloeistof

| Stap | Actie |
| --- | --- |
| 1 | Laat de gebruiker de laptop direct uitzetten door de aan/uit-knop ingedrukt te houden |
| 2 | Stekker en randapparatuur losmaken |
| 3 | Laptop omgekeerd laten staan zodat vloeistof wegloopt, niet schudden |
| 4 | Laptop niet opnieuw aanzetten en niet drogen met een föhn of in de zon |
| 5 | Noteer welke vloeistof het was, zoet (koffie, frisdrank) of niet |

Een zoete vloeistof veroorzaakt sneller corrosie. Breng het apparaat zo snel mogelijk naar de servicedesk.

## Eerste acties bij valschade

1. Vraag of het apparaat nog aangaat en of het scherm, de behuizing of de scharnieren zijn beschadigd.
2. Laat een gebarsten scherm niet verder gebruiken als er glas loskomt.
3. Maak foto's van de schade, het serienummer en de plek van het incident.

## Registratie

- Wie, wanneer, waar en wat er is gebeurd, in neutrale taal.
- Serienummer en assetnummer, en of er vertrouwelijke gegevens op staan.
- Of er een back-up is. De schijf pas uitlezen als dit nodig is en de eigenaar akkoord is.

## Afhandeling

1. Geef de gebruiker een vervangend apparaat uit voorraad.
2. Laat de technische dienst bepalen of reparatie loont, of dat het apparaat wordt afgeschreven.
3. Volg bij ernstige schade het beleid van de organisatie voor afschrijving of vervanging.

## Controle achteraf

- Het ticket bevat foto's, beschrijving en serienummer.
- De gebruiker heeft een werkend vervangend apparaat of een planning.
- De schade is in het assetbeheer vastgelegd.

---
id: fabrikant-hardwarediagnose-tools
title: Ingebouwde hardwarediagnose van Dell, HP en Lenovo gebruiken
category: servicedesk
subcategory: hardware
description: Laat zien hoe je de diagnosetools van fabrikanten start en de resultaten gebruikt in een ticket.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Dell, HP, Lenovo, UEFI]
tags: [hardwarediagnose, uefi, geheugentest, schijftest, foutcode, diagnose]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Dell | https://www.dell.com/support/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel fabrikanten leveren een diagnose mee die buiten Windows draait. Daarmee test je geheugen, opslag, processor en accu zonder besturingssysteem. Het resultaat is meestal ook voor de fabrikant bewijs bij een garantieaanvraag.

## Starten per merk

| Merk | Meestal starten via | Opmerking |
| --- | --- | --- |
| Dell | F12 tijdens het opstarten, kies daarna Diagnostics | Naam en onderdelen verschillen per generatie |
| HP | F2 tijdens het opstarten voor System Diagnostics | Op sommige modellen is er een eigen opstartmenu met meerdere opties |
| Lenovo | F10 op veel modellen, anders via het opstartmenu | De toets verschilt per serie |

Staat de toets niet in dit overzicht, zoek dan het model op de supportsite van de fabrikant. Op het scherm bij het opstarten staat vaak een hint.

## Stappenplan

1. Sluit de laptop aan op de netvoeding en koppel overbodige randapparatuur los.
2. Start de laptop opnieuw op en druk herhaaldelijk op de toets uit de tabel.
3. Kies eerst de snelle test. Leg het resultaat vast, ook als er geen fout wordt gemeld.
4. Wijst de snelle test niets aan terwijl de klacht blijft, voer dan de uitgebreide test van geheugen en opslag uit. Dit kan lang duren.
5. Noteer de foutcode en het bijbehorende validatie- of referentienummer. Maak een foto van het scherm.

## Resultaat in het ticket

- Merk, model, serienummer en datum van de test.
- Onderdeel dat faalt, foutcode en de snelle of uitgebreide test.
- Wat de gebruiker merkte, zoals een blauw scherm, trage schijf of geheugenfouten.

Een geslaagde test sluit softwarefouten niet uit. Ga dan door met diagnose in Windows.

## Controle achteraf

- De foutcode staat in het ticket en is bij de fabrikant opgezocht.
- De juiste vervolgstap is gekozen: onderdeel vervangen, garantieaanvraag of softwareherstel.
- De laptop start na de test weer normaal op.

---
id: opgezwollen-laptopaccu-veilig-afhandelen
title: Opgezwollen laptopaccu herkennen en veilig afhandelen
category: servicedesk
subcategory: hardware
description: Beschrijft de signalen van een opgezwollen accu en de veilige stappen voor opslag en afvoer.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Laptop, Accu, Veiligheid]
tags: [accu, opgezwollen, lithium, brandgevaar, veiligheid, afvoer]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Dell | https://www.dell.com/support/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een lithium-ionaccu kan na verloop van tijd uitzetten. Dat is een veiligheidsrisico: de accu kan heet worden of in brand raken. Met deze stappen herken je de signalen en handel je veilig.

## Signalen

| Signaal | Betekenis |
| --- | --- |
| Touchpad klikt niet meer goed of komt omhoog | Accu duwt van onderen tegen de behuizing |
| Onderkant of toetsenbord bolt op, laptop ligt wiebelig | Zichtbare uitzetting |
| Behuizing laat los of de naad staat open | Ernstige zwelling |
| Chemische of zoetige geur, ongewone warmte | Mogelijk lekkende accu |

## Stappenplan

1. Laat de gebruiker de laptop uitzetten, de lader loskoppelen en niet meer opladen of gebruiken.
2. Leg de laptop op een hard, onbrandbaar oppervlak, weg van papier, gordijnen en andere brandbare spullen.
3. Druk niet op de accu, prik er niet in en probeer hem niet met gereedschap los te wrikken.
4. Is de accu zichtbaar heet, sist hij of ruikt hij sterk, verlaat dan de ruimte en waarschuw de bedrijfshulpverlening of de brandweer volgens de interne procedure.
5. Als de situatie rustig is: leg het apparaat in een niet-brandbare container of aparte ruimte, bij voorkeur buiten het gebouw of in een veilige ruimte, en niet in een kast met ander materiaal.
6. Meld het apparaat in het ticket met foto's en serienummer en geef de gebruiker een vervangend apparaat.

## Afvoer en garantie

- Een accu is chemisch afval. Lever de laptop in bij de inzamelaar die de organisatie hiervoor heeft, niet bij het gewone afval.
- Verstuur het apparaat niet zomaar per post. Vervoer van beschadigde accu's valt onder aparte regels, vraag de leverancier of de inzamelaar hoe dit moet.
- Vraag bij de fabrikant naar garantie of een terugroepactie voor dat model.

## Controle achteraf

- Het apparaat staat veilig opgeslagen en wordt niet meer gebruikt of opgeladen.
- Gebruiker heeft een vervangend apparaat en een datum voor het herstel van gegevens.
- Het assetbeheer vermeldt de afvoer of reparatie.

---
id: werkplekverhuizing-imac
title: Werkplekverhuizing (IMAC) plannen en uitvoeren
category: servicedesk
subcategory: hardware
description: Legt uit hoe je een verhuizing van werkplekken voorbereidt, uitvoert en in het assetbeheer verwerkt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IMAC, Assetbeheer, Netwerk]
tags: [imac, verhuizing, werkplek, assetbeheer, planning, netwerkpoort]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Eigen servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

IMAC staat voor Install, Move, Add, Change. Bij een verhuizing van werkplekken moeten apparatuur, netwerkpoorten, telefonie en gegevens in één keer kloppen. Een goede voorbereiding voorkomt dat gebruikers de eerste dag zonder werkplek zitten.

## Voorbereiding

| Wat | Wie | Wanneer |
| --- | --- | --- |
| Lijst van gebruikers en nieuwe plaatsen | Facilitair of teammanager | Minimaal twee weken van tevoren |
| Netwerkpoorten en wifi per plek | Netwerkbeheer | Voor de verhuisdatum |
| Apparatuur: pc, scherm, dock, telefoon, printer | Servicedesk | Een week van tevoren |
| Toegang en rechten (gebouw, printer, mappen) | Servicedesk en beheer | Voor de verhuisdatum |

## Uitvoering

1. Maak per medewerker een kaartje of ticket met oude en nieuwe plek, apparaten en eventuele afwijkingen (extra scherm, hulpmiddelen).
2. Laat de gebruiker de laatste werkdag afsluiten en documenten opslaan. Zet de pc uit en koppel alles los.
3. Label kabels en apparaten met naam of assetnummer voor het vervoer.
4. Plaats de apparatuur op de nieuwe plek, sluit alles aan en start de pc.
5. Controleer netwerk, aanmelden, printer, telefoon en de dock.

```powershell
ipconfig /all
Test-NetConnection -ComputerName <servernaam> -Port 443
```

6. Laat de gebruiker zelf testen met zijn gebruikelijke programma's en bevestigen dat alles werkt.

## Administratie

- Pas in het assetbeheer de locatie en gebruiker van elk apparaat aan.
- Update de telefoonlijst en de gegevens van de netwerkpoort of patchkast als de poort wisselt.
- Sluit de tickets van de verhuizing af en bewaar de lijst met afwijkingen.

## Controle achteraf

- Elke gebruiker werkt op de nieuwe plek en heeft bevestigd dat alles werkt.
- Assetbeheer komt overeen met de werkelijke locaties.
- Er staan geen losse apparaten of kabels meer op de oude plek.

---
id: weergavetaal-windows-office-wijzigen
title: Weergavetaal van Windows en Office wijzigen voor een gebruiker
category: servicedesk
subcategory: werkplek
description: Beschrijft hoe je de taal van Windows en Office aanpast en wat er niet automatisch meegaat.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Microsoft 365, PowerShell]
tags: [taal, weergavetaal, taalpakket, office, regio, toetsenbord]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker wil Windows of Office in een andere taal, bijvoorbeeld Engels in plaats van Nederlands. De taal van Windows, Office, het toetsenbord en de regio zijn aparte instellingen. Zo voorkom je dat er maar een deel verandert.

## Wat is wat

| Instelling | Bepaalt | Waar |
| --- | --- | --- |
| Weergavetaal van Windows | Menu's, instellingen, dialoogvensters | Instellingen, Tijd en taal, Taal en regio |
| Toetsenbordindeling | Hoe toetsen typen | Zelfde pagina, bij de taal |
| Regio | Datum-, tijd- en getalnotatie | Zelfde pagina, onder Regio |
| Office-taal | Menu's en hulp in de apps | In een Office-app: Bestand, Opties, Taal |

## Stappenplan

1. Open Instellingen, ga naar Tijd en taal, dan Taal en regio, en voeg de gewenste taal toe. Laat het taalpakket downloaden.
2. Kies de nieuwe taal als weergavetaal van Windows. De gebruiker moet zich afmelden en weer aanmelden.
3. Stel zo nodig de toetsenbordindeling en de regio apart in.
4. Open een Office-app, ga naar Bestand, Opties, Taal en kies de weergavetaal. Start de Office-apps opnieuw.
5. Ontbreekt het taalpakket van Office, installeer dit dan via de beheerder of via de beheerportal van Microsoft 365.

Controle en installatie via PowerShell:

```powershell
Get-WinUserLanguageList
Get-WinUILanguageOverride
Install-Language -Language en-US
```

Het laatste commando vereist beheerrechten en een internetverbinding.

## Wat niet automatisch meegaat

- Het aanmeldscherm en systeemaccounts gebruiken soms de oude taal. Pas dit aan via de beheerdersinstellingen bij Taal.
- Apps uit de Store kiezen hun eigen taal of volgen de lijst met talen van de gebruiker.
- Taalpakketten kunnen door beleid zijn geblokkeerd.

## Controle achteraf

- Na opnieuw aanmelden staan Windows en Office in de gekozen taal.
- Toetsenbord en datumnotatie zijn zoals de gebruiker wil.
- Het aanmeldscherm en een nieuwe Office-app zijn gecontroleerd.

---
id: scherm-op-zijn-kop-gespiegeld
title: Beeld staat op zijn kop of verkeerd gedraaid: schermstand herstellen
category: servicedesk
subcategory: werkplek
description: Geeft de snelle oplossingen voor een gedraaid of gespiegeld beeld via instellingen en driver.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, Beeldscherm, Grafische driver]
tags: [scherm, schermstand, gedraaid, liggend, staand, beeldscherm, driver]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat het scherm op zijn kop staat, gedraaid is of een extra scherm verkeerd is ingesteld. Meestal komt dit door een sneltoets of een verkeerde stand in de instellingen en is het in een minuut opgelost.

## Mogelijke oorzaken

| Symptoom | Waarschijnlijke oorzaak |
| --- | --- |
| Beeld staat 90 of 180 graden gedraaid | Schermstand verandert door sneltoets of instelling |
| Beeld verschijnt op het verkeerde scherm | Verkeerd scherm als hoofdscherm of uitgebreid |
| Beeld wordt gedupliceerd in plaats van uitgebreid | Weergavemodus gewijzigd met Windows-toets en P |
| Stand wisselt vanzelf bij tablet of 2-in-1 | Rotatievergrendeling staat uit |

## Stappenplan

1. Klik met de rechtermuisknop op het bureaublad en kies Beeldscherminstellingen.
2. Kies het juiste scherm bovenaan en zoek bij Schaal en indeling de optie Schermstand.
3. Zet de stand op Liggend. Bevestig met Wijzigingen behouden.
4. Zie je meerdere schermen, controleer dan met Identificeren welk scherm welk nummer heeft.
5. Staat het beeld gedupliceerd, druk dan op Windows-toets en P en kies de gewenste modus.
6. Bij een tablet of 2-in-1: schakel de rotatievergrendeling in of uit in het Actiecentrum.
7. Blijft het probleem, dan kan de stand in de driver van de grafische kaart staan. Open het configuratiescherm van de driver, zoek de instelling voor rotatie en zet deze op 0 graden.
8. Werkt dit niet, werk de grafische driver bij of installeer de driver van de fabrikant opnieuw.

Op sommige computers met Intel-graphics werkten sneltoetsen met Ctrl, Alt en een pijltoets voor rotatie. Dit hangt af van driver en instellingen en is niet standaard in Windows.

## Controle achteraf

- Het beeld staat goed en de muis beweegt in de verwachte richting.
- Bij meerdere schermen staan hoofdscherm en volgorde juist.
- Na een herstart blijft de stand goed.

---
id: virtuele-bureaubladen-snap-uitleggen
title: Virtuele bureaubladen en Snap-indelingen uitleggen aan gebruikers
category: servicedesk
subcategory: werkplek
description: Laat zien hoe gebruikers vensters slim indelen en met meerdere bureaubladen werken.
kind: reference
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Snap, Virtuele bureaubladen]
tags: [snap, virtueel bureaublad, sneltoetsen, vensters, productiviteit, windows 11]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers met veel openstaande vensters werken sneller als ze Snap en virtuele bureaubladen gebruiken. Als servicedeskmedewerker leg je dit kort uit, zodat de gebruiker er zelf mee verder kan.

## Sneltoetsen

| Doel | Sneltoets |
| --- | --- |
| Venster links of rechts aan de rand zetten | Windows-toets en pijl-links of pijl-rechts |
| Venster maximaliseren of herstellen | Windows-toets en pijl-omhoog of pijl-omlaag |
| Snap-indelingen tonen | Windows-toets en Z |
| Overzicht van vensters en bureaubladen | Windows-toets en Tab |
| Nieuw virtueel bureaublad | Windows-toets, Ctrl en D |
| Wisselen tussen bureaubladen | Windows-toets, Ctrl en pijl-links of pijl-rechts |
| Huidig bureaublad sluiten | Windows-toets, Ctrl en F4 |

## Uitleg in vier stappen

1. Laat de gebruiker de muis boven de knop Maximaliseren van een venster houden, of Windows-toets en Z gebruiken. Er verschijnt een indeling met vakken.
2. Kies een vak voor het venster. Windows stelt daarna de andere vensters voor om de resterende vakken te vullen.
3. Maak met Windows-toets, Ctrl en D een tweede bureaublad, bijvoorbeeld voor werk en voor communicatie.
4. Sleep in het overzicht (Windows-toets en Tab) een venster naar een ander bureaublad om het te verplaatsen.

## Als het niet werkt

- Controleer in Instellingen, Systeem, Multitasking of Snap-vensters aanstaan.
- Op een extern scherm met lage resolutie passen niet alle indelingen.
- Sommige beheerde apparaten hebben beleid dat instellingen beperkt.
- Na een herstart zijn niet altijd alle bureaubladen terug. Leg de gebruiker uit dat vensters dan op één bureaublad staan.

## Controle achteraf

- De gebruiker kan zelf vensters indelen en tussen bureaubladen wisselen.
- Er is geen instelling per ongeluk uitgezet.
- Voor een extra uitleg kan de gebruiker de sneltoetsen in het ticket terugvinden.

---
id: windows-app-avd-windows365-aanmelden
title: Aanmeldproblemen bij Azure Virtual Desktop en Windows 365 via de Windows App
category: servicedesk
subcategory: werkplek
description: Geeft een diagnosepad voor niet-zichtbare of niet-startende virtuele bureaubladen en Cloud PC's.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Azure Virtual Desktop, Windows 365, Windows App, Microsoft Entra ID]
tags: [avd, windows 365, windows app, cloud pc, aanmelden, workspace, mfa]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker opent de Windows App en ziet geen virtueel bureaublad of Cloud PC, of het bureaublad start niet. Met dit pad bepaal je of het aan de gebruiker, de toewijzing, de aanmelding of het netwerk ligt.

## Diagnose

| Symptoom | Waarschijnlijke oorzaak | Actie |
| --- | --- | --- |
| Aanmelden lukt, lijst is leeg | Gebruiker is niet toegewezen aan een toepassingsgroep of Cloud PC | Controleer toewijzing en licentie |
| Aanmelden mislukt of vraagt steeds opnieuw | Verkeerd account, MFA of voorwaardelijke toegang | Controleer het account en de aanmeldlogboeken |
| Bureaublad is zichtbaar maar start niet | Sessiehost uit of vol, of netwerk geblokkeerd | Laat de beheerder de sessiehost controleren |
| Werkt thuis niet, op kantoor wel | Firewall of proxy blokkeert verkeer | Test de verbinding en andere netwerken |

## Stappenplan

1. Vraag welk account de gebruiker gebruikt en of er een werk- of schoolaccount is. Controleer of de tijd van het apparaat klopt.
2. Laat de gebruiker in de Windows App uit- en weer inloggen en de lijst vernieuwen.
3. Controleer in de beheeromgeving of de gebruiker is toegewezen en bij Windows 365 een licentie heeft.
4. Test de verbinding met de aanmeldservice:

```powershell
Test-NetConnection -ComputerName login.microsoftonline.com -Port 443
```

5. Controleer in de aanmeldlogboeken van Microsoft Entra ID of voorwaardelijke toegang of MFA de aanmelding blokkeert.
6. Probeer een ander netwerk of apparaat om een apparaat- of netwerkprobleem uit te sluiten.
7. Werkt dit niet, installeer de Windows App opnieuw en escaleer met tijdstip, account en foutmelding naar de beheerder van de omgeving.

## Controle achteraf

- De gebruiker ziet het bureaublad of de Cloud PC en kan zich aanmelden.
- De oorzaak staat in het ticket: toewijzing, licentie, aanmelding of netwerk.
- Bij een structureel netwerkprobleem is de beheerder op de hoogte.
