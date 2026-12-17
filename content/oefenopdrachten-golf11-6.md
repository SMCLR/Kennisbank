---
id: oefen-ont-stroombudget-rack
title: Oefenopdracht: Stroomverbruik en UPS-capaciteit berekenen voor een serverrack
category: oefenopdrachten
subcategory: ontwerp
description: Tel het verbruik van de apparatuur in een rack op en bepaal welke UPS-capaciteit en autonomietijd nodig zijn.
kind: template
platform: Documentatie
difficulty: gemiddeld
tech: [UPS, Stroomvoorziening]
tags: [oefenopdracht, ups, stroomverbruik, capaciteit, serverrack, autonomie]
labs: [Rekenblad of papier, Typeplaatjes of specificaties van apparatuur]
wp: [B1-K1-W2]
status: general
source: APC by Schneider Electric | https://www.apc.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert het stroomverbruik van een rack onderbouwd te berekenen en daar een UPS bij te kiezen met voldoende vermogen en overbrugging.

## De opdracht
Het rack bevat: twee servers van 450 W, een opslagsysteem van 300 W, twee switches van 120 W en een firewall van 60 W. Gebruik de waarden als gemeten verbruik.

1. Maak een tabel met per apparaat het verbruik in watt en tel de totalen op.
2. Reken een reserve van 25 procent bij het totaal op voor groei.
3. Een UPS heeft een schijnbaar vermogen in VA en een werkelijk vermogen in W. Neem een arbeidsfactor van 0,9 aan en reken het benodigde aantal VA uit: watt gedeeld door 0,9.
4. Het rack moet bij stroomuitval 15 minuten blijven draaien. Zoek in de specificatie van een UPS-fabrikant de autonomietabel en controleer of het model bij jouw belasting 15 minuten haalt.
5. Noteer welke aannames je hebt gemaakt, bijvoorbeeld over de arbeidsfactor en veroudering van de accu.

| Apparaat | Aantal | Watt per stuk | Totaal |
|---|---|---|---|
| Server | 2 | 450 | 900 |
| Opslag | 1 | 300 | 300 |
| Switch | 2 | 120 | 240 |
| Firewall | 1 | 60 | 60 |

## Beoordelingscriteria
- Het totaal en de reserve zijn correct berekend en de rekenstappen staan erbij.
- Het onderscheid tussen watt en VA is toegepast.
- De autonomietijd is gecontroleerd in een tabel van de fabrikant, niet geschat.
- Aannames zijn benoemd.

## Verwachte uitkomst
Een kort berekeningsblad met totaalverbruik, benodigde VA en een gemotiveerde keuze van UPS-klasse.

## Controle achteraf
Controleer of de UPS-capaciteit boven het berekende vermogen ligt, ook na de reserve. Controleer dat de autonomietijd uit de tabel van de fabrikant komt en dat accuveroudering is genoemd.

---
id: oefen-sec-phishingmail-analyseren
title: Oefenopdracht: Een verdachte e-mail beoordelen aan de hand van headers en links
category: oefenopdrachten
subcategory: security
description: Controleer afzender, SPF- en DKIM-resultaten en linkbestemmingen van een verdachte e-mail en geef een onderbouwd oordeel.
kind: template
platform: Documentatie
difficulty: beginner
tech: [E-mail, SPF, DKIM]
tags: [oefenopdracht, phishing, e-mailheaders, spf, dkim, linkcontrole]
labs: [Verdachte e-mail uit een testpostvak, Teksteditor]
wp: [B1-K3-W1]
status: general
source: M3AAWG | https://www.m3aawg.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert een verdachte e-mail stap voor stap te beoordelen en je oordeel te onderbouwen met gegevens uit de headers en de links.

## De opdracht
Gebruik een voorbeeldmail uit een testpostvak of een mail die je docent aanlevert. Open de mail niet door op links te klikken.

1. Open de volledige berichtheaders (in de meeste e-mailprogramma's via Eigenschappen of Bericht bekijken als bron) en kopieer ze naar een teksteditor.
2. Vergelijk het veld From met Return-Path en Reply-To. Noteer afwijkende domeinen.
3. Zoek de regel Authentication-Results en noteer de uitkomsten voor spf, dkim en dmarc (pass, fail of none).
4. Beweeg over elke link zonder te klikken en noteer het echte domein naast de zichtbare tekst.
5. Beoordeel de inhoud: urgentie, onverwachte bijlage, vraag om gegevens.

| Controlepunt | Bevinding | Verdacht? |
|---|---|---|
| Domein From en Return-Path gelijk | | |
| SPF-resultaat | | |
| DKIM-resultaat | | |
| Linkdomein past bij afzender | | |

## Beoordelingscriteria
- Elke bevinding is uit de headers of links overgenomen.
- Het oordeel (phishing, twijfel of legitiem) is gemotiveerd.
- Er is niet op links geklikt en geen bijlage geopend.

## Verwachte uitkomst
Een ingevulde tabel en een oordeel van enkele zinnen, met een advies of de mail gemeld moet worden.

## Controle achteraf
Controleer dat een geslaagde SPF- of DKIM-controle niet automatisch betekent dat de mail betrouwbaar is: een aanvaller kan een eigen domein met geldige instellingen gebruiken. Het linkdomein blijft doorslaggevend.

---
id: oefen-sec-mfa-registratie-entra
title: Oefenopdracht: MFA-registratie van gebruikers controleren in Microsoft Entra ID
category: oefenopdrachten
subcategory: security
description: Zoek gebruikers zonder geregistreerde MFA-methode op in Microsoft Entra ID en stel een opvolgactie voor.
kind: template
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, MFA, PowerShell]
tags: [oefenopdracht, mfa, entra-id, authenticatiemethoden, rapportage, identiteit]
labs: [Testtenant van Microsoft 365, Account met leesrechten voor rapporten]
wp: [B1-K3-W2]
status: general
source: Microsoft | https://learn.microsoft.com/entra/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert vaststellen welke gebruikers nog geen MFA-methode hebben geregistreerd en welke vervolgstap daarbij past.

## De opdracht
Werk in een testtenant, niet in productie.

1. Meld je aan bij het Entra-beheercentrum en open in het onderdeel Authentication methods het rapport User registration details.
2. Filter op gebruikers zonder MFA-registratie en noteer hun aantal en hun rol (gewone gebruiker of beheerder).
3. Haal dezelfde gegevens op met PowerShell. Dit vraagt de module Microsoft.Graph en het recht AuditLog.Read.All.

```powershell
Connect-MgGraph -Scopes "AuditLog.Read.All"
Get-MgReportAuthenticationMethodUserRegistrationDetail -All |
  Where-Object { -not $_.IsMfaRegistered } |
  Select-Object UserPrincipalName, IsAdmin, MethodsRegistered
```

4. Rangschik de lijst op risico: beheerders zonder MFA bovenaan.
5. Stel per groep een opvolgactie voor, bijvoorbeeld een herinneringsmail, een begeleide registratie of een beleid dat registratie afdwingt.

## Beoordelingscriteria
- De lijst komt uit het rapport of het commando en niet uit het hoofd.
- Beheerders zonder MFA zijn apart benoemd.
- Elke opvolgactie is concreet, met een verantwoordelijke en een termijn.
- Er is niets aan accounts gewijzigd.

## Verwachte uitkomst
Een lijst van gebruikers zonder geregistreerde methode met een voorstel voor opvolging per groep.

## Controle achteraf
Controleer dat het rapport en het PowerShell-resultaat hetzelfde aantal gebruikers tonen. Bij een verschil kan het rapport vertraagd zijn; noteer dat in je verslag.

---
id: oefen-sec-defender-status-scan
title: Oefenopdracht: Status van Microsoft Defender controleren en een scan starten met PowerShell
category: oefenopdrachten
subcategory: security
description: Lees de definitieversie en de beveiligingsonderdelen van Microsoft Defender uit en voer een snelle scan uit.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Microsoft Defender, PowerShell]
tags: [oefenopdracht, defender, antivirus, scan, definities, powershell]
labs: [Windows 10 of 11 client, PowerShell als beheerder]
wp: [B1-K3-W1]
status: general
source: Microsoft | https://learn.microsoft.com/microsoft-365/security/defender-endpoint/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert de status van Microsoft Defender op een client controleren en een snelle scan starten zonder de grafische interface.

## De opdracht
Gebruik een eigen testcomputer waarop Microsoft Defender de actieve virusscanner is.

1. Open PowerShell als beheerder.
2. Lees de status uit en noteer de velden uit de tabel.

```powershell
Get-MpComputerStatus | Select-Object AntivirusEnabled, RealTimeProtectionEnabled, BehaviorMonitorEnabled, AntivirusSignatureVersion, AntivirusSignatureLastUpdated
```

3. Werk de definities bij en start een snelle scan.

```powershell
Update-MpSignature
Start-MpScan -ScanType QuickScan
```

4. Bekijk daarna of er dreigingen zijn gevonden.

```powershell
Get-MpThreatDetection
```

| Veld | Waarde | Wat verwacht je? |
|---|---|---|
| AntivirusEnabled | | True |
| RealTimeProtectionEnabled | | True |
| AntivirusSignatureLastUpdated | | Recent (dagen, geen weken) |

## Beoordelingscriteria
- De waarden zijn uit de uitvoer overgenomen.
- Een afwijking, zoals een uitgeschakelde real-timebescherming of oude definities, is benoemd.
- De scan is gestart en het resultaat is genoteerd.

## Verwachte uitkomst
Een ingevulde tabel en de melding dat de snelle scan is afgerond, met of zonder gevonden dreigingen.

## Controle achteraf
Controleer dat de datum van de definities na het uitvoeren van Update-MpSignature recent is. Staat er een andere virusscanner actief, dan kan Defender in passieve modus staan en klopt de uitvoer niet voor deze opdracht.

---
id: oefen-sec-autoruns-persistentie
title: Oefenopdracht: Automatisch startende programma's op persistentie controleren met Autoruns
category: oefenopdrachten
subcategory: security
description: Beoordeel opstartitems op handtekening en herkomst en markeer verdachte vermeldingen.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Sysinternals, Autoruns, Windows]
tags: [oefenopdracht, autoruns, persistentie, opstartitems, sysinternals, malware]
labs: [Windows 10 of 11 testcomputer of virtuele machine, Autoruns van Sysinternals]
wp: [B1-K3-W2]
status: general
source: Microsoft Sysinternals | https://learn.microsoft.com/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert zien welke programma's, services en taken automatisch starten en welke daarvan extra aandacht verdienen.

## De opdracht
Download Autoruns alleen van de site van Microsoft Sysinternals en gebruik een testcomputer of virtuele machine.

1. Start Autoruns als beheerder. Wacht tot het scannen klaar is.
2. Zet in het menu Options de keuzes Hide Microsoft Entries en Verify Code Signatures aan en ververs de lijst.
3. Open de tabbladen Logon, Services en Scheduled Tasks en kijk naar de kolommen Publisher en Image Path.
4. Markeer items die geen geldige handtekening hebben, een onbekende uitgever tonen of starten vanuit een map als AppData of Temp.
5. Zoek van elk gemarkeerd item de herkomst op: welk programma hoort erbij en is dat bewust geïnstalleerd?

Dezelfde lijst haal je met de opdrachtregelversie op:

```text
autorunsc -accepteula -a * -s -c > autoruns.csv
```

Verwijder of schakel in deze opdracht niets uit. Alleen beoordelen en rapporteren.

## Beoordelingscriteria
- Er zijn minstens drie gemarkeerde items met een korte reden.
- Per item is de herkomst onderzocht, niet alleen de naam bekeken.
- Een ontbrekende handtekening is niet automatisch als kwaadaardig bestempeld; de afweging staat erbij.

## Verwachte uitkomst
Een lijst met verdachte of onduidelijke opstartitems, elk met pad, uitgever en een voorstel: laten staan, nader onderzoeken of melden.

## Controle achteraf
Controleer dat je het uitvoerbestand autoruns.csv hebt bewaard als vergelijking voor later. Controleer dat er niets is gewijzigd aan de opstartitems.

---
id: oefen-sec-datalek-meldplicht
title: Oefenopdracht: Beoordelen of een incident onder de meldplicht datalekken valt
category: oefenopdrachten
subcategory: security
description: Doorloop aan de hand van casussen de afweging of melding bij de Autoriteit Persoonsgegevens nodig is.
kind: template
platform: Documentatie
difficulty: gemiddeld
tech: [AVG, Privacy]
tags: [oefenopdracht, datalek, avg, meldplicht, autoriteit-persoonsgegevens, privacy]
labs: [Drie casusbeschrijvingen, Meldformulier of checklist van je organisatie]
wp: [P2-K1-W1]
status: general
source: Autoriteit Persoonsgegevens | https://autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert beoordelen of een beveiligingsincident een datalek is dat gemeld moet worden, en wie je dan moet informeren.

## De opdracht
Beoordeel de drie casussen hieronder met de stappen daarna.

- Casus A: een medewerker verstuurt een lijst met namen, adressen en medische gegevens van cliënten per ongeluk naar een extern adres.
- Casus B: een versleutelde laptop met klantgegevens wordt gestolen; de sleutel is niet aanwezig.
- Casus C: een testserver met alleen verzonnen gegevens wordt gehackt.

1. Stel vast of er persoonsgegevens zijn betrokken.
2. Stel vast of de vertrouwelijkheid, integriteit of beschikbaarheid is aangetast.
3. Schat in of er een risico is voor de rechten en vrijheden van betrokkenen. Gebruik de categorieën laag, gemiddeld en hoog.
4. Bepaal of melding bij de Autoriteit Persoonsgegevens nodig is. Volgens de AVG moet dat zonder onredelijke vertraging en zo mogelijk binnen 72 uur na ontdekking als er een risico bestaat.
5. Bepaal of ook de betrokkenen zelf geïnformeerd moeten worden; dat is nodig bij een hoog risico.
6. Noteer elk incident, ook als je niet meldt, in het register van datalekken.

| Casus | Persoonsgegevens | Risico | Melden AP | Betrokkenen informeren |
|---|---|---|---|---|
| A | | | | |
| B | | | | |
| C | | | | |

## Beoordelingscriteria
- Elke casus heeft een gemotiveerde keuze met de afweging erbij.
- De termijn van 72 uur is genoemd.
- Het verschil tussen melden aan de toezichthouder en informeren van betrokkenen is correct toegepast.

## Verwachte uitkomst
Een ingevulde tabel met een korte onderbouwing per casus.

## Controle achteraf
Controleer dat casus C geen melding vereist omdat er geen echte persoonsgegevens zijn, en dat je ook die conclusie hebt vastgelegd. Raadpleeg bij twijfel altijd de functionaris gegevensbescherming.

---
id: oefen-sec-sysmon-events
title: Oefenopdracht: Sysmon installeren in een lab en procesgebeurtenissen lezen
category: oefenopdrachten
subcategory: security
description: Installeer Sysmon met de standaardconfiguratie en zoek procescreatie-events terug in het logboek.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [Sysmon, Sysinternals, PowerShell]
tags: [oefenopdracht, sysmon, logging, procescreatie, eventlog, detectie]
labs: [Windows 10 of 11 virtuele machine, Sysmon van Sysinternals, PowerShell als beheerder]
wp: [B1-K3-W2]
status: general
source: Microsoft Sysinternals | https://learn.microsoft.com/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert Sysmon in een lab te installeren en procesgegevens terug te vinden die het standaard Windows-logboek niet laat zien.

## De opdracht
Voer dit alleen uit in een virtuele machine of testcomputer.

1. Download Sysmon van de site van Microsoft Sysinternals en pak het uit.
2. Installeer Sysmon met de standaardinstellingen. Een eigen of gedeeld configuratiebestand mag je met de optie -i meegeven, maar controleer dat bestand eerst.

```text
sysmon64 -accepteula -i
```

3. Start een paar programma's, bijvoorbeeld Kladblok en een PowerShell-venster.
4. Lees de procescreatie-events (Event ID 1) uit het logboek Microsoft-Windows-Sysmon/Operational.

```powershell
Get-WinEvent -LogName "Microsoft-Windows-Sysmon/Operational" -FilterXPath "*[System[EventID=1]]" -MaxEvents 10 |
  Select-Object TimeCreated, Message
```

5. Zoek in het bericht van een event de velden Image, CommandLine en ParentImage en noteer welk programma welk ander programma startte.

Verwijder Sysmon na afloop met het commando hieronder. Dat verwijdert de service en stopt het loggen.

```text
sysmon64 -u
```

## Beoordelingscriteria
- Minstens drie procescreatie-events zijn teruggevonden en beschreven.
- Image, CommandLine en ParentImage zijn juist weergegeven.
- Sysmon is alleen in een lab geïnstalleerd en na afloop verwijderd.

## Verwachte uitkomst
Een korte beschrijving van de keten van processen die je hebt gestart, met opdrachtregel en bovenliggend proces.

## Controle achteraf
Controleer na verwijderen dat de service Sysmon64 niet meer bestaat en dat er geen nieuwe events in het Sysmon-logboek verschijnen.

---
id: oefen-sec-usb-opslag-blokkeren
title: Oefenopdracht: Het gebruik van USB-opslag blokkeren via groepsbeleid
category: oefenopdrachten
subcategory: security
description: Stel een beleid voor verwisselbare opslag in en test de werking op een client.
kind: template
platform: Windows Server en Windows 10/11
difficulty: gemiddeld
tech: [Groepsbeleid, Active Directory, Windows]
tags: [oefenopdracht, groepsbeleid, usb, verwisselbare-opslag, gpo, dataverlies]
labs: [Domeincontroller in een lab, Windows-client in het domein, USB-stick met testbestanden]
wp: [B1-K3-W1]
status: general
source: Microsoft | https://learn.microsoft.com/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert het gebruik van USB-opslag via een groepsbeleid te beperken en te controleren of het beleid echt werkt.

## De opdracht
Werk alleen in een lab en koppel het beleid aan een testorganisatie-eenheid (OU) met één clientcomputer.

1. Open de Group Policy Management Console en maak een nieuw beleid, bijvoorbeeld USB-test.
2. Ga in de Group Policy Management Editor naar Computer Configuration, Policies, Administrative Templates, System, Removable Storage Access.
3. Schakel Removable Disks: Deny write access in. Wil je ook lezen blokkeren, gebruik dan Removable Disks: Deny read access of All Removable Storage classes: Deny all access.
4. Koppel het beleid aan de testOU.
5. Ververs het beleid op de client en controleer of het is toegepast.

```text
gpupdate /force
gpresult /r /scope computer
```

6. Steek de USB-stick in de client en probeer een bestand naar de stick te kopiëren. Noteer de melding.
7. Test ook met een gebruiker die niet is gekoppeld aan de testOU.

## Beoordelingscriteria
- Het beleid verschijnt in de uitvoer van gpresult onder de toegepaste beleidsobjecten.
- Het schrijven naar de stick wordt aantoonbaar geweigerd.
- Je hebt de test op een computer buiten de testOU herhaald en het verschil beschreven.

## Verwachte uitkomst
Een werkend beleid met een korte testverslag: instelling, toepassing, resultaat en het gedrag buiten de testOU.

## Controle achteraf
Controleer dat een computer buiten de testOU nog gewoon naar een USB-stick kan schrijven. Laat in een echte omgeving altijd een uitzonderingsprocedure vaststellen voor beheerders en toetsen.

---
id: oefen-sec-cis-benchmark-toets
title: Oefenopdracht: Een Windows-client toetsen aan een selectie CIS-benchmarkregels
category: oefenopdrachten
subcategory: security
description: Controleer tien instellingen van een Windows-client tegen de CIS-benchmark en rapporteer afwijkingen.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [CIS Benchmarks, PowerShell, Windows]
tags: [oefenopdracht, cis-benchmark, hardening, compliance, windows, audit]
labs: [Windows 10 of 11 testcomputer, PowerShell als beheerder, CIS-benchmarkdocument voor jouw Windows-versie]
wp: [B1-K3-W1]
status: general
source: Center for Internet Security | https://www.cisecurity.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert instellingen van een client te vergelijken met een erkende referentie en afwijkingen overzichtelijk te rapporteren.

## De opdracht
Haal het CIS-benchmarkdocument voor jouw Windows-versie op bij het Center for Internet Security en zoek per onderstaand punt de aanbevolen waarde op. Wijzig niets.

| Nr | Instelling | Commando om te lezen |
|---|---|---|
| 1 | Minimale wachtwoordlengte | net accounts |
| 2 | Drempel voor accountvergrendeling | net accounts |
| 3 | Gastaccount uitgeschakeld | Get-LocalUser Guest |
| 4 | Firewall domeinprofiel aan | Get-NetFirewallProfile |
| 5 | Firewall privéprofiel aan | Get-NetFirewallProfile |
| 6 | Firewall openbaar profiel aan | Get-NetFirewallProfile |
| 7 | SMBv1-server uitgeschakeld | Get-SmbServerConfiguration |
| 8 | BitLocker op systeemschijf | manage-bde -status |
| 9 | Gebruikersaccountbeheer (UAC) aan | zie hieronder |
| 10 | Time-out voor inactieve sessie | zie hieronder |

Voor punt 9 en 10 lees je twee registerwaarden uit:

```powershell
Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" |
  Select-Object EnableLUA, InactivityTimeoutSecs
```

Een ontbrekende waarde betekent dat die instelling niet is geconfigureerd.

## Beoordelingscriteria
- Per punt staan de gemeten waarde, de waarde uit de benchmark en het oordeel (conform of afwijkend).
- De benchmarkwaarden komen uit het document, niet uit het geheugen.
- Elke afwijking heeft een voorstel voor herstel, zonder het uit te voeren.

## Verwachte uitkomst
Een tabel met tien regels en een korte samenvatting: aantal conforme en afwijkende instellingen.

## Controle achteraf
Controleer dat je het benchmarkdocument van de juiste Windows-versie hebt gebruikt en dat elke afwijking is herleid tot een nummer uit dat document.

---
id: oefen-sec-wachtwoordmanager-beleid
title: Oefenopdracht: Een advies opstellen voor het invoeren van een zakelijke wachtwoordmanager
category: oefenopdrachten
subcategory: security
description: Vergelijk opties voor een zakelijke wachtwoordmanager op versleuteling, delen en herstel en schrijf een kort advies.
kind: template
platform: Documentatie
difficulty: gemiddeld
tech: [Wachtwoordmanager, Beleid]
tags: [oefenopdracht, wachtwoordmanager, advies, delen, herstel, versleuteling]
labs: [Documentatie van twee of drie wachtwoordmanagers, Tekstverwerker]
wp: [P2-K2-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel
Je leert een zakelijk product vergelijken op beveiliging en beheer en een onderbouwd advies schrijven voor de directie of het team.

## De opdracht
Je organisatie van 40 medewerkers gebruikt nu gedeelde spreadsheets voor wachtwoorden. Kies twee of drie wachtwoordmanagers en lees hun officiële documentatie.

1. Zoek per product op hoe de kluis wordt versleuteld en of de leverancier de sleutel kan inzien.
2. Zoek op hoe wachtwoorden veilig met een team worden gedeeld en of je rechten per kluis of map kunt instellen.
3. Zoek op wat er gebeurt als een medewerker zijn hoofdwachtwoord vergeet of de organisatie vertrekt: is herstel mogelijk en wie beheert dat?
4. Controleer of MFA voor de kluis ondersteund wordt en of de beheerder activiteiten kan inzien.
5. Vul de tabel in en schrijf een advies van maximaal een halve pagina.

| Criterium | Product 1 | Product 2 |
|---|---|---|
| Versleuteling aan clientzijde | | |
| Teamdeling met rechten | | |
| Herstel bij vergeten hoofdwachtwoord | | |
| MFA ondersteund | | |
| Auditlog voor beheerder | | |
| Kosten per gebruiker | | |

## Beoordelingscriteria
- Elke cel is gebaseerd op officiële documentatie en bevat een bron.
- Het advies noemt één keuze met argumenten en een risico.
- De invoering is realistisch, bijvoorbeeld met een pilot en een instructie voor medewerkers.

## Verwachte uitkomst
Een ingevulde vergelijkingstabel en een kort advies met een voorgestelde aanpak voor invoering.

## Controle achteraf
Controleer dat het advies het herstelproces uitlegt en dat nergens een echt wachtwoord of een echte sleutel in het document staat. Gebruik in voorbeelden altijd <wachtwoord>.
