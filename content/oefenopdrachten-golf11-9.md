---
id: oefen-wsrv-dfs-naamruimte
title: Oefenopdracht: Een DFS-naamruimte inrichten voor gedeelde mappen
category: oefenopdrachten
subcategory: windows-server
description: Oefenopdracht waarin je een domeingebaseerde DFS-naamruimte maakt en bestaande shares eraan koppelt.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, DFS, PowerShell]
tags: [oefenopdracht, dfs, naamruimte, shares, bestandsserver]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je geeft gebruikers één vast pad naar gedeelde mappen, ook als de shares op verschillende servers staan.

## Uitgangssituatie

- Een domein `contoso.local` met een domeincontroller en een bestandsserver `SRV01`.
- Op SRV01 bestaan de shares `Verkoop` en `Inkoop`.
- Je werkt als domeinbeheerder op SRV01.

## De opdracht

1. Installeer de DFS-rol:

```powershell
Install-WindowsFeature FS-DFS-Namespace, RSAT-DFS-Mgmt-Con
```

2. Maak een domeingebaseerde naamruimte met een eigen share als hoofd. Maak eerst de map en de share `Bedrijfsdata` aan op SRV01:

```powershell
New-Item -Path 'C:\DFSRoots\Bedrijfsdata' -ItemType Directory
New-SmbShare -Name 'Bedrijfsdata' -Path 'C:\DFSRoots\Bedrijfsdata' -ReadAccess 'Everyone'
New-DfsnRoot -Path '\\contoso.local\Bedrijfsdata' -TargetPath '\\SRV01\Bedrijfsdata' -Type DomainV2
```

3. Koppel de bestaande shares als mappen in de naamruimte:

```powershell
New-DfsnFolder -Path '\\contoso.local\Bedrijfsdata\Verkoop' -TargetPath '\\SRV01\Verkoop'
New-DfsnFolder -Path '\\contoso.local\Bedrijfsdata\Inkoop' -TargetPath '\\SRV01\Inkoop'
```

4. Open op een domein-pc het pad `\\contoso.local\Bedrijfsdata` in Verkenner en controleer dat beide mappen zichtbaar zijn.

## Beoordelingscriteria

| Onderdeel | Eis |
| --- | --- |
| Naamruimte | Type DomainV2, bereikbaar via de domeinnaam |
| Mappen | Verkoop en Inkoop verwijzen naar de juiste share |
| Rechten | De NTFS-rechten op de shares zijn niet gewijzigd |

## Controle achteraf

```powershell
Get-DfsnRoot -Path '\\contoso.local\Bedrijfsdata'
Get-DfsnFolder -Path '\\contoso.local\Bedrijfsdata\*'
Get-DfsnFolderTarget -Path '\\contoso.local\Bedrijfsdata\Verkoop'
```

- Elke map toont de verwachte doelmap `\\SRV01\...`.
- Het pad werkt vanaf een client zonder de servernaam te gebruiken.
- Je kunt uitleggen wat er gebeurt als je later een doelmap naar een andere server verplaatst.
---
id: oefen-wsrv-printserver-gpo
title: Oefenopdracht: Een printer delen via een printserver en uitrollen met groepsbeleid
category: oefenopdrachten
subcategory: windows-server
description: Oefenopdracht waarin je een printer deelt op een printserver en via een GPO aan één afdeling toewijst.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Afdrukservices, Groepsbeleid]
tags: [oefenopdracht, printserver, printer, gpo, groepsbeleid]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je deelt een netwerkprinter centraal en zorgt dat alleen de afdeling Verkoop de printer automatisch krijgt.

## Uitgangssituatie

- Een member server `PRINT01` en een domeincontroller met Groepsbeleidsbeheer.
- Een netwerkprinter met IP-adres `192.168.10.50` en een geschikt stuurprogramma.
- Een OU `Verkoop` met een testgebruiker en een testcomputer.

## De opdracht

1. Installeer de rol op PRINT01:

```powershell
Install-WindowsFeature Print-Services -IncludeManagementTools
```

2. Maak de poort en de gedeelde printer aan. De drivernaam moet exact overeenkomen met een geinstalleerd stuurprogramma (controleer met `Get-PrinterDriver`):

```powershell
Add-PrinterPort -Name 'IP_192.168.10.50' -PrinterHostAddress '192.168.10.50'
Add-Printer -Name 'Printer-Verkoop' -DriverName '<drivernaam>' -PortName 'IP_192.168.10.50' -Shared -ShareName 'Printer-Verkoop'
```

3. Maak in Groepsbeleidsbeheer een GPO `Printer Verkoop` en koppel die aan de OU Verkoop.
4. Voeg onder Gebruikersconfiguratie, Voorkeuren, Configuratiescherm-instellingen, Printers een gedeelde printer toe met het pad `\\PRINT01\Printer-Verkoop`. Kies als actie Maken of Bijwerken.
5. Meld de testgebruiker aan op de testcomputer.

## Beoordelingscriteria

| Onderdeel | Eis |
| --- | --- |
| Printer | Gedeeld en bereikbaar via `\\PRINT01\Printer-Verkoop` |
| GPO | Gekoppeld aan de OU Verkoop, niet aan het hele domein |
| Resultaat | Printer verschijnt zonder handmatige actie |

## Controle achteraf

```powershell
Get-Printer -ComputerName PRINT01 | Select-Object Name, ShareName, Shared
gpresult /r /scope user
Get-Printer
```

- De printer staat in de lijst van de testgebruiker en niet bij een gebruiker buiten Verkoop.
- Een testpagina wordt afgedrukt.
- Je legt uit waarom je de printer per gebruiker en niet per computer hebt toegewezen.
---
id: oefen-wsrv-server-core-sconfig
title: Oefenopdracht: Een Server Core-installatie basisconfigureren met sconfig
category: oefenopdrachten
subcategory: windows-server
description: Oefenopdracht waarin je een Server Core-installatie inricht met sconfig en extern beheer controleert.
kind: template
platform: Windows Server 2019/2022
difficulty: beginner
tech: [Windows Server, Server Core, sconfig]
tags: [oefenopdracht, server core, sconfig, beheer op afstand]
wp: [B1-K1-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt een Server Core-server zonder grafische interface zo in dat je hem daarna op afstand kunt beheren.

## Uitgangssituatie

- Een nieuwe VM met Windows Server Server Core, nog niet geconfigureerd.
- Een beheerpc of beheerserver in hetzelfde netwerk.
- Gewenste gegevens: naam `CORE01`, IP-adres `192.168.10.20/24`, gateway `192.168.10.1`, DNS `192.168.10.10`.

## De opdracht

1. Meld je aan en start het configuratiemenu:

```text
sconfig
```

2. Werk de volgende onderdelen af via de menukeuzes:

| Onderdeel in sconfig | Actie |
| --- | --- |
| Computernaam | Wijzig naar CORE01 en herstart |
| Netwerkinstellingen | Stel het vaste IP-adres, de gateway en de DNS-server in |
| Datum en tijd | Controleer tijdzone en tijd |
| Windows Update-instellingen | Kies de gewenste updatemodus |
| Updates downloaden en installeren | Installeer de beschikbare updates |
| Extern beheer configureren | Zet extern beheer aan |
| Extern bureaublad | Schakel in als de opdracht dat vraagt |

3. Controleer de instellingen in de opdrachtprompt van de server:

```text
hostname
ipconfig /all
```

4. Maak vanaf de beheerpc verbinding:

```powershell
Test-WSMan -ComputerName 192.168.10.20
Enter-PSSession -ComputerName 192.168.10.20 -Credential (Get-Credential)
```

Staat de server niet in hetzelfde domein, voeg het IP-adres dan toe aan de TrustedHosts van de beheerpc of neem de server eerst op in het domein.

## Beoordelingscriteria

- Naam en netwerkinstellingen komen overeen met de opdracht.
- Er staan geen openstaande updates meer.
- Verbinden op afstand lukt zonder fouten.

## Controle achteraf

- `hostname` toont CORE01.
- De PowerShell-sessie op afstand opent op de juiste server.
- Je kunt uitleggen waarom Server Core een kleiner aanvalsoppervlak heeft dan een installatie met Bureaublad.
---
id: oefen-wsrv-fsmo-rollen
title: Oefenopdracht: FSMO-rollen opvragen en naar een andere domeincontroller verplaatsen
category: oefenopdrachten
subcategory: windows-server
description: Oefenopdracht waarin je de FSMO-rolhouders opvraagt en een rol gecontroleerd naar een tweede domeincontroller verplaatst.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Windows Server, Active Directory, FSMO, PowerShell]
tags: [oefenopdracht, fsmo, domeincontroller, netdom, active directory]
wp: [B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je weet welke domeincontroller (DC) welke FSMO-rol heeft en verplaatst een rol op de nette manier.

## Uitgangssituatie

- Een testdomein met twee DC's, `DC01` en `DC02`, die met elkaar repliceren.
- Je werkt als lid van Enterprise Admins en Schema Admins op een testomgeving.

## De opdracht

1. Vraag alle rolhouders op:

```text
netdom query fsmo
```

2. Vraag ze op met PowerShell en noteer de uitkomst in een tabel:

```powershell
Get-ADDomain | Select-Object PDCEmulator, RIDMaster, InfrastructureMaster
Get-ADForest | Select-Object SchemaMaster, DomainNamingMaster
```

| Rol | Houder voor de wijziging | Houder na de wijziging |
| --- | --- | --- |
| Schema master | | |
| Domain naming master | | |
| PDC-emulator | | |
| RID master | | |
| Infrastructure master | | |

3. Controleer eerst de replicatie:

```text
repadmin /replsummary
```

4. Verplaats de PDC-emulator naar DC02:

```powershell
Move-ADDirectoryServerOperationMasterRole -Identity 'DC02' -OperationMasterRole PDCEmulator
```

5. Vraag de rolhouders opnieuw op en vul de tabel verder in.

> Waarschuwing: het overnemen van een rol (seizen) is voor een DC die definitief niet meer terugkomt. Gebruik dat in deze opdracht niet.

## Beoordelingscriteria

- De tabel is volledig en klopt met de uitvoer.
- De replicatie was in orde voor de verplaatsing.
- Alleen de gevraagde rol is verplaatst.

## Controle achteraf

```text
netdom query fsmo
dcdiag /test:knowsofroleholders
```

- Beide commando's tonen DC02 als houder van de PDC-emulator.
- Je legt uit welke rol je bij een uitval als eerste mist en waarom.
---
id: oefen-wsrv-tijdsync-w32tm
title: Oefenopdracht: Tijdsynchronisatie in een domein controleren met w32tm
category: oefenopdrachten
subcategory: windows-server
description: Oefenopdracht waarin je de tijdbron van DC's en clients controleert en de PDC-emulator op een externe bron instelt.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Windows Time, w32tm]
tags: [oefenopdracht, w32tm, tijdsynchronisatie, ntp, pdc-emulator]
wp: [B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je controleert of de tijd in het domein klopt en stelt de PDC-emulator in op een externe tijdbron.

## Uitgangssituatie

- Een domein met een PDC-emulator, een tweede DC en een domeinclient.
- De PDC-emulator bereikt internet via UDP-poort 123.

## De opdracht

1. Vraag op elke machine de huidige tijdbron en status op:

```text
w32tm /query /source
w32tm /query /status
```

2. Noteer in een tabel welke bron elke machine gebruikt. Een domeinlid hoort normaal een DC als bron te hebben.

| Machine | Rol | Tijdbron |
| --- | --- | --- |
| DC01 | PDC-emulator | |
| DC02 | Extra DC | |
| PC01 | Client | |

3. Stel op de PDC-emulator externe NTP-servers in (voorbeeld, kies eigen servers):

```text
w32tm /config /manualpeerlist:"0.nl.pool.ntp.org 1.nl.pool.ntp.org" /syncfromflags:manual /reliable:yes /update
net stop w32time
net start w32time
w32tm /resync
```

4. Meet het verschil tussen de client en de PDC-emulator:

```text
w32tm /stripchart /computer:DC01 /samples:5 /dataonly
```

5. Forceer op de client een nieuwe synchronisatie met `w32tm /resync` en kijk of de afwijking klein blijft.

## Beoordelingscriteria

- De tabel met tijdbronnen is volledig.
- Alleen de PDC-emulator gebruikt een externe bron.
- De afwijking tussen client en DC is verklaard.

## Controle achteraf

```text
w32tm /query /configuration
w32tm /monitor
```

- De PDC-emulator toont de handmatig ingestelde peers.
- De andere DC's en clients synchroniseren via het domein.
- Je legt uit waarom Kerberos last heeft van een te grote tijdafwijking.
---
id: oefen-wsrv-ad-sites-subnetten
title: Oefenopdracht: AD-sites en subnetten inrichten voor een tweede vestiging
category: oefenopdrachten
subcategory: windows-server
description: Oefenopdracht waarin je een AD-site met subnet aanmaakt en controleert bij welke site een client hoort.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, Active Directory, Sites en Services, PowerShell]
tags: [oefenopdracht, ad-sites, subnetten, replicatie, vestiging]
wp: [B1-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt Active Directory in voor een tweede vestiging, zodat clients daar de dichtstbijzijnde domeincontroller gebruiken.

## Uitgangssituatie

- Een domein met de standaardsite `Default-First-Site-Name` en subnet `10.10.0.0/24` voor het hoofdkantoor.
- De nieuwe vestiging Utrecht heeft subnet `10.20.0.0/24`.

## De opdracht

1. Controleer de bestaande situatie:

```powershell
Get-ADReplicationSite -Filter *
Get-ADReplicationSubnet -Filter * | Select-Object Name, Site
```

2. Maak de site en het subnet aan:

```powershell
New-ADReplicationSite -Name 'Utrecht'
New-ADReplicationSubnet -Name '10.20.0.0/24' -Site 'Utrecht'
```

3. Koppel de sites met een sitelink:

```powershell
New-ADReplicationSiteLink -Name 'Hoofdkantoor-Utrecht' -SitesIncluded 'Default-First-Site-Name','Utrecht' -Cost 100 -ReplicationFrequencyInMinutes 15
```

4. Controleer de resultaten ook grafisch in Active Directory-sites en -services (`dssite.msc`).
5. Meld je aan op een client met een adres uit `10.20.0.0/24` en vraag de site op:

```text
nltest /dsgetsite
```

## Beoordelingscriteria

| Onderdeel | Eis |
| --- | --- |
| Site | Utrecht bestaat |
| Subnet | 10.20.0.0/24 is aan Utrecht gekoppeld |
| Sitelink | Beide sites zijn opgenomen met de opgegeven kosten |

## Controle achteraf

- `nltest /dsgetsite` op de client in Utrecht toont `Utrecht`.
- Een client op het hoofdkantoor toont nog steeds `Default-First-Site-Name`.
- Je legt uit wat er gebeurt met een client waarvan het adres in geen enkel subnet valt.
---
id: oefen-win-herstelpunt-terugzetten
title: Oefenopdracht: Een systeemherstelpunt maken en na een software-installatie terugzetten
category: oefenopdrachten
subcategory: windows
description: Oefenopdracht waarin je handmatig een herstelpunt maakt en een wijziging terugdraait met Systeemherstel.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Systeemherstel, PowerShell]
tags: [oefenopdracht, systeemherstel, herstelpunt, terugzetten]
wp: [B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je maakt een herstelpunt voor een wijziging en draait die daarna terug.

## Uitgangssituatie

- Een testcomputer met Windows 10 of 11 en een beheerdersaccount.
- Een klein, onschuldig programma om te installeren.
- Persoonlijke bestanden worden door Systeemherstel niet teruggezet. Maak toch een kopie van belangrijke bestanden.

## De opdracht

1. Controleer of systeembeveiliging aan staat voor station C: (Systeemeigenschappen, tabblad Systeembeveiliging). Zet het zo nodig aan.
2. Maak een herstelpunt. Windows maakt standaard hooguit eens in de 24 uur automatisch een herstelpunt via deze opdracht, dus controleer het resultaat:

```powershell
Checkpoint-Computer -Description 'Voor installatie testprogramma' -RestorePointType MODIFY_SETTINGS
Get-ComputerRestorePoint
```

3. Installeer het testprogramma en controleer dat het in Instellingen, Apps staat.
4. Start Systeemherstel:

```text
rstrui.exe
```

5. Kies het herstelpunt uit stap 2, bekijk met Zoeken naar betrokken programma's wat er verdwijnt en voer het herstel uit.
6. Meld je na de herstart aan.

## Beoordelingscriteria

- Het herstelpunt bestaat voor de installatie.
- Het testprogramma is na het herstel verdwenen.
- Je persoonlijke bestanden zijn ongewijzigd.

## Controle achteraf

```powershell
Get-ComputerRestorePoint
```

- De lijst bevat het herstelpunt met de juiste beschrijving.
- Het programma staat niet meer in de applijst.
- Je legt uit wat Systeemherstel wel en niet terugzet, en wanneer je liever een back-up gebruikt.
---
id: oefen-win-driver-terugdraaien
title: Oefenopdracht: Een stuurprogramma bijwerken en terugdraaien in Apparaatbeheer
category: oefenopdrachten
subcategory: windows
description: Oefenopdracht waarin je een driverversie opzoekt, het stuurprogramma bijwerkt en een eerdere versie terugzet.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Apparaatbeheer, Stuurprogramma's]
tags: [oefenopdracht, stuurprogramma, driver, apparaatbeheer, terugdraaien]
wp: [B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leest de driverversie van een apparaat af, werkt die bij en draait de wijziging terug als dat nodig is.

## Uitgangssituatie

- Een testcomputer met Windows 10 of 11 en een beheerdersaccount.
- Een onschuldig apparaat voor de oefening, bijvoorbeeld de audio-adapter. Kies geen netwerkkaart op een computer waarop je alleen via het netwerk werkt.
- Maak vooraf een herstelpunt.

## De opdracht

1. Open Apparaatbeheer (`devmgmt.msc`) en zoek het gekozen apparaat.
2. Noteer de huidige driverversie en datum, via Eigenschappen, tabblad Stuurprogramma, of met PowerShell:

```powershell
Get-CimInstance Win32_PnPSignedDriver |
  Where-Object DeviceName -like '*audio*' |
  Select-Object DeviceName, DriverVersion, DriverDate
```

3. Kies Stuurprogramma bijwerken en laat Windows automatisch zoeken, of gebruik een driver van de fabrikant.
4. Controleer de nieuwe versie met dezelfde opdracht en noteer die.
5. Draai de wijziging terug: Eigenschappen, tabblad Stuurprogramma, Vorig stuurprogramma. Is deze knop grijs, dan bewaart Windows geen eerdere versie.
6. Controleer de versie opnieuw.

| Moment | Versie | Datum |
| --- | --- | --- |
| Voor bijwerken | | |
| Na bijwerken | | |
| Na terugdraaien | | |

## Beoordelingscriteria

- De tabel is volledig en klopt met de uitvoer.
- Het apparaat werkt na het terugdraaien.
- Je noemt een reden voor het terugdraaien.

## Controle achteraf

- De versie na het terugdraaien is gelijk aan de versie voor het bijwerken.
- In Apparaatbeheer staat geen apparaat met een geel uitroepteken.
- Je legt uit waarom je een herstelpunt maakt voor je een driver wijzigt.
---
id: oefen-win-lokaal-groepsbeleid
title: Oefenopdracht: Een instelling vastzetten met de lokale groepsbeleidseditor en controleren
category: oefenopdrachten
subcategory: windows
description: Oefenopdracht waarin je een lokaal beleid instelt en met gpresult en het register aantoont dat het actief is.
kind: template
platform: Windows 10/11 Pro
difficulty: gemiddeld
tech: [Windows, Lokaal groepsbeleid, gpresult, Register]
tags: [oefenopdracht, gpedit, lokaal beleid, gpresult, register]
wp: [B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zet een instelling vast via lokaal beleid en laat zien dat die ook echt actief is.

## Uitgangssituatie

- Een testcomputer met Windows 10 of 11 Pro, Enterprise of Education. Windows Home heeft geen lokale groepsbeleidseditor.
- Een lokaal beheerdersaccount.

## De opdracht

1. Start de editor:

```text
gpedit.msc
```

2. Ga naar Gebruikersconfiguratie, Beheersjablonen, Configuratiescherm. Open de instelling Toegang tot het Configuratiescherm en Instellingen weigeren (in het Engels: Prohibit access to Control Panel and PC settings) en zet die op Ingeschakeld.
3. Pas het beleid toe:

```text
gpupdate /force
```

4. Meld je af en weer aan. Probeer het Configuratiescherm te openen en leg het resultaat vast.
5. Toon het beleid in het rapport van de toegepaste instellingen:

```text
gpresult /scope user /h C:\Temp\rapport.html
```

6. Zoek de waarde op in het register:

```text
reg query "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoControlPanel
```

7. Herstel de instelling naar Niet geconfigureerd en voer `gpupdate /force` opnieuw uit.

## Beoordelingscriteria

| Onderdeel | Eis |
| --- | --- |
| Beleid | Ingeschakeld en bewezen met gpresult |
| Register | De waarde `NoControlPanel` is 1 tijdens het beleid |
| Herstel | Na stap 7 opent het Configuratiescherm weer |

## Controle achteraf

- Het HTML-rapport noemt de instelling onder toegepaste beleidsobjecten van de gebruiker.
- De registerwaarde is na het herstel verdwenen of 0.
- Je legt uit waarom een beleid een instelling vastzet, terwijl een gewone wijziging door de gebruiker ongedaan gemaakt kan worden.
---
id: oefen-win-tijdelijk-profiel-herstel
title: Oefenopdracht: Een gebruiker die met een tijdelijk profiel aanmeldt weer aan het juiste profiel koppelen
category: oefenopdrachten
subcategory: windows
description: Oefenopdracht waarin je de ProfileList in het register onderzoekt en een profiel herstelt zonder gegevensverlies.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Gebruikersprofielen, Register]
tags: [oefenopdracht, tijdelijk profiel, profilelist, register, herstel]
wp: [B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker krijgt bij het aanmelden de melding dat hij met een tijdelijk profiel is aangemeld. Je herstelt de koppeling met het oorspronkelijke profiel.

## Uitgangssituatie

- Een testcomputer met een gebruiker `Jan` die een tijdelijk profiel krijgt.
- Een tweede lokaal beheerdersaccount om mee in te loggen.
- De map `C:\Users\Jan` bestaat nog met de bestanden van Jan.

## De opdracht

1. Meld Jan af en meld je aan als beheerder. Zoek de SID van Jan:

```powershell
Get-LocalUser -Name Jan | Select-Object Name, SID
```

2. Maak een kopie van de gegevens:

```text
robocopy C:\Users\Jan D:\Backup\Jan /E /XJ
```

3. Exporteer de sleutel als veiligheidskopie:

```text
reg export "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList" D:\Backup\profilelist.reg
```

4. Open `regedit` en ga naar `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList`. Zoek onder de SID van Jan twee sleutels: een met en een zonder `.bak`. Bekijk bij beide de waarde `ProfileImagePath`.
5. Hernoem de sleutel zonder `.bak` (de tijdelijke) naar `<SID>.old`. Verwijder daarna `.bak` van de andere sleutel, zodat die weer `<SID>` heet.
6. Zet in de herstelde sleutel de waarden `State` en `RefCount` op 0 en controleer dat `ProfileImagePath` naar `C:\Users\Jan` wijst.
7. Herstart de computer en laat Jan aanmelden.

> Waarschuwing: verwijder de map `C:\Users\Jan` niet. Daarin staan de gegevens van de gebruiker.

## Beoordelingscriteria

- Er is een back-up gemaakt voor de wijziging.
- Alleen de ProfileList-sleutels van Jan zijn aangepast.
- Jan ziet zijn eigen bureaublad en bestanden.

## Controle achteraf

```powershell
whoami /user
echo $env:USERPROFILE
```

- `USERPROFILE` wijst naar `C:\Users\Jan` en niet naar een tijdelijke map.
- De melding over een tijdelijk profiel komt niet meer terug.
- Je noemt twee mogelijke oorzaken, zoals een onzorgvuldige afsluiting of een vergrendeld profielbestand.
