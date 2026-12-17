---
id: werken-vanuit-buitenland-roaming-geoblokkering
title: Werken vanuit het buitenland: roaming, geoblokkering en aanmeldblokkades
category: servicedesk
subcategory: mobiel
description: Voorkom en los de problemen op die medewerkers op reis tegenkomen met mobiele data, aanmelden en toegang.
kind: troubleshooting
platform: Windows, iOS, Android
difficulty: beginner
tech: [Microsoft Entra ID, Conditional Access, Mobiele telefonie]
tags: [roaming, geoblokkering, conditional access, buitenland, mfa, thuiswerken, reizen]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft Entra | https://www.microsoft.com/security/business/identity-access/microsoft-entra-id | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers die in het buitenland werken, melden vaak dat ze niet kunnen inloggen, geen mobiele data hebben of geen MFA-code ontvangen. Dit artikel helpt je om de oorzaak snel te vinden en om reizigers vooraf goed voor te bereiden.

## Veelvoorkomende oorzaken

| Symptoom | Oorzaak | Aanpak |
| --- | --- | --- |
| Melding dat toegang is geblokkeerd | Conditional Access blokkeert het land | Controleer het aanmeldlogboek en laat de beheerder het land toestaan |
| Geen sms met MFA-code | Geen bereik of roaming staat uit | Gebruik de Authenticator-app via wifi |
| Geen mobiele data | Dataroaming uit of buiten het abonnement | Controleer het abonnement bij de provider |
| Bedrijfsapp werkt niet | Het IP-adres valt buiten de toegestane reeksen | Laat de gebruiker via de VPN verbinden |

## Stappen bij een melding

1. Vraag in welk land de gebruiker zit, sinds wanneer en welke foutmelding verschijnt.
2. Zoek in het Entra-beheercentrum onder de aanmeldlogboeken de mislukte poging van de gebruiker op en lees welk beleid is toegepast.
3. Is het land geblokkeerd door beleid, dan beslist de beheerder of er een tijdelijke uitzondering komt. Maak die nooit zonder goedkeuring.
4. Staat dataroaming uit, laat de gebruiker die bij de telefooninstellingen inschakelen, of werk via wifi.
5. Geef een tijdelijke oplossing voor MFA, bijvoorbeeld een Authenticator-melding via wifi in plaats van sms.

## Voorbereiding voor reizigers

- Meld het reisland vooraf, zodat beleid en abonnement kunnen worden aangepast.
- Controleer dat de Authenticator-app is ingesteld en werkt via wifi.
- Test de VPN-verbinding voor vertrek.
- Binnen de EU geldt roaming zonder extra kosten tegen het binnenlandse tarief, maar buiten de EU niet altijd. Raadpleeg het abonnement.

> [!LET OP] Neem op een reis geen apparaat mee met gevoelige gegevens naar landen waarvoor de organisatie een reisbeleid heeft zonder toestemming van de beveiligingsfunctionaris.

## Controle achteraf

- De gebruiker kan zich aanmelden en MFA doorlopen.
- Een eventuele uitzondering in het beleid heeft een einddatum en is vastgelegd in het ticket.
- Na terugkomst is de tijdelijke uitzondering ingetrokken.
---
id: draadloos-presenteren-clickshare-miracast
title: Draadloos presenteren met ClickShare, Miracast of AirPlay ondersteunen
category: servicedesk
subcategory: vergaderen
description: Een diagnosepad voor het geval draadloos scherm delen in een vergaderruimte niet lukt.
kind: troubleshooting
platform: Windows 11, macOS, vergaderruimte
difficulty: beginner
tech: [ClickShare, Miracast, AirPlay]
tags: [clickshare, miracast, airplay, vergaderruimte, scherm delen, presenteren, wifi]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Barco ClickShare | https://www.barco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In vergaderruimtes gebruiken mensen draadloze presentatiesystemen. Dit artikel geeft een vaste volgorde om te bepalen of het probleem bij het laptopscherm, de ruimte, het netwerk of de gebruiker ligt.

## Verschil tussen de technieken

| Techniek | Hoe het werkt | Veelvoorkomend probleem |
| --- | --- | --- |
| ClickShare | Knop of app koppelt aan de basisunit | Knop niet gekoppeld, app of firmware verouderd |
| Miracast | Directe wifi-verbinding tussen laptop en scherm | Wifi staat uit of stuurprogramma ondersteunt het niet |
| AirPlay | Via het netwerk met Apple-apparaten | Apparaten zitten niet in hetzelfde netwerk of subnet |

## Diagnosepad

1. Vraag in welke ruimte, welke techniek en wat er precies gebeurt: geen verbinding, geen beeld of vertraagd beeld.
2. Controleer of het scherm in de ruimte aanstaat en op de juiste ingang staat.
3. Test met een andere laptop. Werkt die wel, dan ligt het aan de laptop of de gebruiker. Werkt niets, dan ligt het aan de ruimte.
4. Bij Miracast: druk op Windows-toets + K en kies het scherm. Controleer of wifi aanstaat.
5. Bij ClickShare: sluit de knop aan op de USB-poort, wacht op de koppeling en probeer de ClickShare-app als alternatief.
6. Bij AirPlay: controleer dat apparaten in hetzelfde netwerk zitten. Netwerkbeheer moet mDNS-verkeer toestaan tussen segmenten.
7. Is beeld traag, kies dan een lagere resolutie of verbind de laptop met een kabel.

> [!LET OP] Wijzig geen instellingen op de basisunit zonder beheerder. Een verkeerde wijziging treft alle gebruikers van de ruimte.

## Controle achteraf

- Een testpresentatie met beeld en geluid werkt.
- Je hebt de ruimtenaam en de techniek in het ticket genoteerd.
- Bij een structureel probleem is een melding aan de beheerder van de ruimteapparatuur gedaan.
---
id: defender-malwaremelding-werkplek-servicedesk
title: Defender-melding over malware op een werkplek: wat de servicedesk doet
category: servicedesk
subcategory: beveiliging
description: De eerste stappen, vragen en escalatie wanneer een gebruiker een malwaremelding ziet.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Microsoft Defender Antivirus, PowerShell]
tags: [defender, malware, virus, melding, beveiligingsincident, escalatie, quarantaine]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft Defender | https://www.microsoft.com/security/business/microsoft-defender | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt een melding van Defender over malware. Dit artikel beschrijft wat je vraagt, wat je controleert en wanneer je het incident doorzet naar het beveiligingsteam.

## Eerst vragen stellen

- Wat stond er letterlijk in de melding en welke bestandsnaam of dreigingsnaam werd genoemd?
- Wat deed de gebruiker op dat moment: een bijlage openen, een download of een USB-stick?
- Is de melding verdwenen of staat het apparaat nog in de blokkade?
- Heeft de gebruiker op een link geklikt of gegevens ingevuld?

## Controle op de werkplek

1. Laat de gebruiker de laptop niet uitzetten en geen verdachte bestanden meer openen.
2. Open **Windows-beveiliging > Virus- en bedreigingsbeveiliging > Beveiligingsgeschiedenis** en lees de melding en de genomen actie.
3. Controleer via PowerShell de detecties:

```powershell
Get-MpThreatDetection
Get-MpComputerStatus | Select-Object AntivirusSignatureLastUpdated, RealTimeProtectionEnabled
```

4. Werk de definities bij en start een snelle scan:

```powershell
Update-MpSignature
Start-MpScan -ScanType QuickScan
```

## Beslismatrix

| Situatie | Actie |
| --- | --- |
| Bedreiging geblokkeerd of in quarantaine, geen klik door gebruiker | Noteer, scan en sluit na bevestiging |
| Gebruiker heeft bestand uitgevoerd of gegevens ingevuld | Escaleer direct naar het beveiligingsteam, wijzig het wachtwoord via een veilig kanaal |
| Beveiliging staat uit of kan niet worden bijgewerkt | Escaleer, laat de gebruiker het apparaat niet gebruiken |
| Meerdere gebruikers melden hetzelfde | Behandel als incident |

> [!WAARSCHUWING] Verwijder niets uit de quarantaine en schakel Defender niet uit om een bestand toch te openen.

## Controle achteraf

- De scan toont geen openstaande bedreigingen.
- Het ticket bevat dreigingsnaam, bestand, tijdstip en genomen acties.
- Bij escalatie is het beveiligingsteam bevestigd op de hoogte.
---
id: bestand-in-gebruik-niet-verwijderen
title: Bestand kan niet worden verwijderd of hernoemd omdat het in gebruik is
category: servicedesk
subcategory: werkplek
description: Zo vind je het proces dat een lokaal bestand vergrendelt en geef je het veilig vrij.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Resource Monitor, Sysinternals]
tags: [bestand in gebruik, vergrendeld, handle, resource monitor, verwijderen, proces, sysinternals]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Sysinternals Handle | https://learn.microsoft.com/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows geeft de melding dat een bestand in gebruik is wanneer een proces het geopend houdt. Hier leer je dat proces te vinden en netjes af te sluiten, zonder gegevens te verliezen.

## Oorzaken

| Oorzaak | Voorbeeld |
| --- | --- |
| Een open programma | Word of Excel heeft het document nog open |
| Een achtergrondproces | Antivirus, indexering of een synchronisatieclient |
| Verkenner-voorbeeld | Het voorbeeldvenster houdt het bestand vast |
| Een vastgelopen proces | Een app die niet goed is afgesloten |

## Stappen

1. Sluit de app die het bestand gebruikt en sluit het voorbeeldvenster in Verkenner.
2. Start de computer opnieuw als de gebruiker niet kan vinden wat het bestand vasthoudt. Dit werkt meestal.
3. Open Resource Monitor met `resmon`. Ga naar het tabblad **CPU** en zoek bij **Gekoppelde ingangen** op een deel van de bestandsnaam.
4. Noteer het proces dat het bestand gebruikt en bepaal of de gebruiker het veilig kan afsluiten.
5. Sluit het programma normaal af. Pas als dat niet lukt, beëindig je het proces via Taakbeheer.

Met Handle van Sysinternals kun je dezelfde zoekactie op de opdrachtregel doen:

```powershell
.\handle.exe -nobanner "rapport.xlsx"
```

> [!WAARSCHUWING] Beëindig geen proces zonder te weten wat het doet. Niet-opgeslagen werk gaat verloren en systeemprocessen kunnen Windows laten vastlopen.

## Controle achteraf

- Het bestand kan zonder melding worden verwijderd of hernoemd.
- De gebruiker heeft geen gegevens verloren.
- Keert het probleem steeds terug bij hetzelfde bestand, noteer dan het proces en controleer synchronisatie of antivirus.
---
id: barcodescanner-verkeerde-tekens
title: Barcodescanner typt verkeerde tekens door toetsenbordemulatie
category: servicedesk
subcategory: hardware
description: Waarom scanners verkeerde tekens invoeren en hoe je indeling en scannerinstellingen op elkaar afstemt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Barcodescanner, HID, Toetsenbordindeling]
tags: [barcodescanner, toetsenbordemulatie, toetsenbordindeling, hid, verkeerde tekens, caps lock]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Windows toetsenbordinstellingen | https://support.microsoft.com/windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel scanners gedragen zich als toetsenbord. Ze sturen toetsaanslagen naar Windows, dus een afwijkende toetsenbordindeling levert verkeerde tekens op. Dit artikel legt uit hoe je de oorzaak vindt.

## Waarom het misgaat

Een scanner in HID-toetsenbordmodus stuurt toetscodes, geen tekens. Windows zet die om met de actieve toetsenbordindeling. Staat de scanner op een Amerikaanse indeling en Windows op Nederlands of Belgisch, dan worden bijvoorbeeld symbolen en koppeltekens anders.

| Symptoom | Waarschijnlijke oorzaak |
| --- | --- |
| Symbolen zoals - of / komen anders uit | Indeling scanner wijkt af van Windows |
| Alles in hoofdletters of omgekeerd | Caps Lock staat aan of de scanner stuurt Caps-Lock-gegevens |
| Cijfers worden letters | Indeling of invoertaal is anders |
| Extra tekens aan begin of eind | Prefix of suffix staat ingesteld |

## Stappen

1. Test eerst in Kladblok. Scan een barcode en vergelijk het resultaat met de verwachte waarde.
2. Controleer de actieve invoertaal rechtsonder of via **Instellingen > Tijd en taal > Taal en regio**.
3. Zet Caps Lock uit en scan opnieuw.
4. Pas de scanner aan op de toetsenbordindeling van de werkplek. Dit gaat meestal door een programmeercode uit de handleiding van de fabrikant te scannen. Gebruik alleen de codes uit de handleiding van het exacte model.
5. Controleer prefix en suffix. Een Enter-teken aan het eind is normaal, andere tekens meestal niet.
6. Biedt het model een seriële of USB-COM-modus, dan kan dat toetsenbordafhankelijkheid vermijden. Dit vraagt aanpassing van de applicatie.

> [!LET OP] Scan nooit een programmeercode zonder te weten wat die doet. Het kan de scanner terugzetten naar de fabrieksinstellingen.

## Controle achteraf

- Een testbarcode verschijnt in Kladblok exact zoals verwacht.
- De scanner werkt ook in de bedrijfsapplicatie.
- De gekozen instelling is in het ticket vastgelegd voor vervangende scanners.
---
id: dect-headset-basisstation-koppelen
title: Draadloze DECT-headset koppelen aan basisstation en telefoon
category: servicedesk
subcategory: hardware
description: Het koppelen en de veelvoorkomende verbindingsproblemen van DECT-headsets op de werkplek.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [DECT, Headset, Softphone]
tags: [dect, headset, basisstation, koppelen, jabra, poly, bereik, softphone]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Jabra | https://www.jabra.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DECT-headsets verbinden via een eigen basisstation en niet via Bluetooth. Hier lees je hoe je een headset koppelt en wat je controleert als de verbinding wegvalt of het geluid ontbreekt.

## Verschil met Bluetooth

DECT gebruikt een eigen radioverbinding met een basisstation of USB-dongle. Er is meestal een groter bereik en minder last van wifi-storing. Een headset hoort bij één basisstation. De exacte koppelstappen verschillen per merk en model, dus gebruik de handleiding van het model.

## Koppelen

1. Sluit het basisstation aan op stroom en op de pc via USB. Laat de headset opladen.
2. Zet de headset in de koppelstand volgens de handleiding. Vaak is dat een knop op het basisstation of een combinatie op de headset.
3. Wacht tot het lampje op basisstation en headset aangeeft dat de verbinding gelukt is.
4. Kies in **Instellingen > Systeem > Geluid** de headset als uitvoer en invoer, of stel deze in de softphone in.
5. Test met een gesprek of testoproep.

## Veelvoorkomende problemen

| Probleem | Oorzaak | Aanpak |
| --- | --- | --- |
| Geen geluid | Verkeerd apparaat gekozen in Windows of softphone | Kies de headset als standaard |
| Verbinding valt weg | Te ver weg, storing of lege batterij | Kom dichterbij en laad op |
| Beltoon alleen op de pc | Telefoonkoppeling niet ingesteld | Volg de koppelstappen van het model |
| Twee headsets storen elkaar | Meerdere basisstations dicht bij elkaar | Koppel opnieuw en houd afstand |

Veel fabrikanten bieden software voor firmware-updates en instellingen, zoals Jabra Direct of Poly Lens. Gebruik die alleen als de organisatie dit toestaat.

> [!LET OP] Een koppeling opnieuw doen wist de oude koppeling. Controleer eerst of de headset niet aan een andere gebruiker is toegewezen.

## Controle achteraf

- De gebruiker hoort de beltoon en kan bellen in de softphone.
- De headset blijft verbonden binnen de gebruikelijke werkruimte.
- Model, basisstation en oplossing staan in het ticket.
---
id: phishingsimulatie-vragen-gebruikers
title: Gebruikersvragen over phishingsimulaties afhandelen
category: servicedesk
subcategory: beveiliging
description: Richtlijnen om vragen over testmails te beantwoorden zonder de simulatie te verraden.
kind: procedure
platform: E-mail, servicedesk
difficulty: beginner
tech: [Phishingsimulatie, Microsoft Defender, E-mailbeveiliging]
tags: [phishing, simulatie, testmail, awareness, beveiliging, melden, servicedesk]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft Defender voor Office 365 | https://www.microsoft.com/security/business/siem-and-xdr/microsoft-defender-office-365 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties sturen phishingsimulaties om bewustzijn te meten. Gebruikers bellen dan met vragen als: is deze mail echt? Dit artikel helpt je om goed te reageren zonder de simulatie te verraden en zonder iemand te beschuldigen.

## Uitgangspunten

- Behandel elke melding van een verdachte mail serieus en bedank de melder.
- Vraag niet of de gebruiker op de link heeft geklikt op een toon die als verwijt klinkt.
- Verraad niet of een mail onderdeel van een simulatie is, tenzij het beveiligingsteam dat uitdrukkelijk toestaat.
- Het doel is dat gebruikers melden, niet dat ze klakkeloos vertrouwen.

## Stappen

1. Vraag de afzender, het onderwerp en het tijdstip van de mail.
2. Vraag of de gebruiker iets heeft aangeklikt, geopend of ingevuld.
3. Raadpleeg de afgesproken lijst of het kanaal van het beveiligingsteam. Daar staat of er een simulatie loopt.
4. Antwoord volgens de afspraak. Standaardantwoord: de mail is gemeld en wordt beoordeeld, verwijder hem niet en klik nergens op.
5. Heeft de gebruiker wel gegevens ingevuld in een mogelijk echte aanval, behandel dat als incident en escaleer naar het beveiligingsteam.

## Voorbeeldantwoord

```text
Bedankt voor je melding. Wij beoordelen de mail. Klik tot die tijd niet op links
of bijlagen en beantwoord de mail niet. Gebruik de meldknop in Outlook.
```

| Situatie | Reactie |
| --- | --- |
| Gebruiker meldt via de meldknop | Bedank en sluit af |
| Gebruiker klikte op de link | Geruststellen, melden aan het beveiligingsteam |
| Gebruiker is boos over de test | Verwijs naar het beveiligingsteam of de communicatie van de organisatie |

## Controle achteraf

- Het ticket bevat afzender, onderwerp en wat de gebruiker deed.
- Het beveiligingsteam is op de hoogte gebracht als er geklikt of ingevuld is.
- De gebruiker weet hoe hij verdachte mail meldt.
---
id: mac-ondersteunen-voor-windows-medewerkers
title: Mac-gebruikers ondersteunen als Windows-gewende servicedeskmedewerker
category: servicedesk
subcategory: mobiel
description: Vertaalt Windows-begrippen naar macOS zodat je Mac-gebruikers zelfverzekerd kunt instrueren.
kind: reference
platform: macOS
difficulty: beginner
tech: [macOS, Terminal]
tags: [mac, macos, finder, systeeminstellingen, activiteitenweergave, sneltoetsen, apple]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Apple Support | https://support.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je kent Windows goed, maar een gebruiker belt met een Mac. Deze vertaaltabel helpt je om dezelfde vragen te stellen en de juiste plek te vinden.

## Begrippen vertaald

| Windows | macOS |
| --- | --- |
| Verkenner | Finder |
| Taakbeheer | Activiteitenweergave |
| Instellingen of Configuratiescherm | Systeeminstellingen |
| Ctrl | Command |
| Alt + Tab | Command + Tab |
| Windows-toets + zoeken | Command + spatiebalk (Spotlight) |
| Afsluiten van een vastgelopen app | Command + Option + Esc |
| Schermafbeelding | Command + Shift + 4 of 5 |
| Verborgen bestanden tonen | Command + Shift + punt in Finder |

## Systeemgegevens opvragen

Laat de gebruiker de Terminal openen via Spotlight en dit uitvoeren:

```bash
sw_vers
system_profiler SPHardwareDataType
networksetup -listallhardwareports
```

De eerste regel toont de macOS-versie, de tweede model en geheugen en de derde de netwerkinterfaces. Ook via het Apple-menu en **Over deze Mac** vind je versie en serienummer.

## Handige stappen

1. Stel altijd eerst de macOS-versie vast, want menu's verschillen per versie.
2. Een app die niet reageert: laat de gebruiker de app afsluiten met Command + Option + Esc.
3. Een DNS-probleem op de Mac: de cache kan worden geleegd, maar de commando's verschillen per versie. Controleer eerst een bron van Apple.
4. Een apparaat dat beheerd wordt door een MDM, kan instellingen vergrendeld hebben. Vraag of het apparaat is ingeschreven.

> [!LET OP] Laat gebruikers geen commando's met sudo uitvoeren die je niet zelf begrijpt. Een verkeerd commando op macOS kan systeembestanden wijzigen.

## Controle achteraf

- Je hebt macOS-versie en model in het ticket vastgelegd.
- De gebruiker heeft de stappen zelf kunnen uitvoeren.
- Voor onbekende problemen heb je opgeschaald naar iemand met Mac-ervaring.
---
id: office-voor-mac-activeren-autoupdate
title: Microsoft 365 Apps op Mac activeren en bijwerken met AutoUpdate
category: servicedesk
subcategory: software
description: Activering, licentiemeldingen en updates van Office op macOS.
kind: troubleshooting
platform: macOS
difficulty: gemiddeld
tech: [Microsoft 365 Apps, Microsoft AutoUpdate, macOS]
tags: [office, mac, activeren, licentie, autoupdate, microsoft 365, bijwerken]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Microsoft 365 | https://www.microsoft.com/microsoft-365 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Mac meldt Office soms dat het product niet is geactiveerd of dat er een update ontbreekt. Dit artikel beschrijft hoe je activering en updates controleert.

## Activering

Office op Mac wordt geactiveerd door aan te melden met het werk- of schoolaccount waaraan een licentie is toegewezen.

| Melding | Oorzaak | Aanpak |
| --- | --- | --- |
| Aanmelden vereist | Gebruiker is niet aangemeld | Meld aan met het werkaccount |
| Geen licentie gevonden | Geen Microsoft 365-licentie toegewezen | Controleer de licentietoewijzing in het beheercentrum |
| Verkeerd account | Persoonlijk account in gebruik | Meld af en meld aan met het werkaccount |
| Beperkte functionaliteit | Abonnement verlopen of niet gesynchroniseerd | Controleer licentie en meld opnieuw aan |

## Stappen

1. Open een Office-app, bijvoorbeeld Word, en kies in het accountmenu **Afmelden**.
2. Sluit alle Office-apps en open Word opnieuw.
3. Meld aan met het werkaccount en doorloop de MFA-vraag.
4. Controleer in het beheercentrum dat de gebruiker een passende licentie heeft.

## Bijwerken met AutoUpdate

Microsoft AutoUpdate beheert updates. Open een Office-app en kies **Help > Controleren op updates**. Kies daarna de update voor de apps en wacht tot de installatie klaar is. Sluit alle Office-apps vooraf, anders vraagt de installatie om ze te sluiten.

Beheert de organisatie updates centraal, via bijvoorbeeld Intune, dan kan de gebruiker de updatekanalen niet zelf wijzigen. Vraag dan de beheerder.

> [!LET OP] Verwijder geen licentiebestanden of sleutelhangeritems op de Mac zonder instructie van de beheerder. Dit kan andere apps laten uitloggen.

## Controle achteraf

- Word toont het account van de gebruiker en geen activeringsmelding.
- AutoUpdate meldt dat de apps up-to-date zijn.
- Het ticket bevat de Office-versie en de oplossing.
---
id: sticky-notes-terughalen
title: Sticky Notes-notities terughalen na nieuwe laptop of nieuw profiel
category: servicedesk
subcategory: werkplek
description: Waar Sticky Notes worden opgeslagen en hoe gebruikers ze via hun account terugkrijgen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Sticky Notes, Microsoft 365, Windows]
tags: [sticky notes, notities, nieuw profiel, nieuwe laptop, synchronisatie, herstellen, account]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Sticky Notes | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers bewaren belangrijke dingen in Sticky Notes. Na een nieuwe laptop of een nieuw profiel zijn de notities weg. Dit artikel legt uit waar ze staan en hoe je ze terugkrijgt.

## Waar staan de notities

| Plek | Toelichting |
| --- | --- |
| Account in de cloud | Bij aanmelden met een werk- of schoolaccount worden notities gesynchroniseerd |
| Lokaal profiel | Een lokale kopie staat in het gebruikersprofiel van de app |
| Outlook | Gesynchroniseerde notities kunnen ook in de map Notities van de mailbox staan |

De lokale gegevens staan in de map van het app-pakket:

```text
%LocalAppData%\Packages\Microsoft.MicrosoftStickyNotes_8wekyb3d8bbwe\LocalState
```

## Stappen voor herstel

1. Open op de nieuwe laptop of in het nieuwe profiel de app Sticky Notes.
2. Meld aan met hetzelfde werkaccount als vroeger. Een ander account toont andere notities.
3. Wacht enkele minuten en kies in de instellingen van de app **Nu synchroniseren**.
4. Zijn ze niet zichtbaar, vraag dan of de gebruiker de notities eerder met synchronisatie gebruikte. Zonder synchronisatie bestaan ze alleen lokaal.
5. Staat de oude schijf of het oude profiel nog beschikbaar, laat de beheerder dan de bovengenoemde map kopiëren en controleer welke bestanden daarin staan.
6. Controleer de map Notities in Outlook als alternatief.

> [!LET OP] Overschrijf nooit de bestanden van een bestaand werkend profiel zonder een kopie te maken. De gebruiker kan daarmee nieuwe notities kwijtraken.

## Controle achteraf

- De gebruiker ziet de verwachte notities.
- Het account in de app is het juiste werkaccount.
- Je hebt de gebruiker uitgelegd dat aanmelden met synchronisatie nodig is om notities te behouden.
