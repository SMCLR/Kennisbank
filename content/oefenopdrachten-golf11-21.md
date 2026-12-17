---
id: oefenopdracht-wsrv-iscsi-target-koppelen
title: Oefenopdracht: Een iSCSI-doel aanbieden op Windows Server en koppelen met de initiator
category: oefenopdrachten
subcategory: windows-server
description: De student maakt een virtuele iSCSI-schijf aan op een server en koppelt die als volume op een tweede server.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [Windows Server, iSCSI, PowerShell]
tags: [oefenopdracht, oefening, iscsi, opslag, target, initiator]
labs: [Twee Windows Server-VM's: stor01 (192.168.10.10) als target en app01 (192.168.10.20) als initiator]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je biedt opslag over het netwerk aan via iSCSI en koppelt die op een tweede server als gewone schijf. Zo leer je het verschil tussen target (aanbieder) en initiator (gebruiker).

## De opdracht

Voer stap 1 tot en met 4 uit op stor01.

1. Installeer de rol iSCSI Target Server:

```powershell
Install-WindowsFeature FS-iSCSITarget-Server -IncludeManagementTools
```

2. Maak een virtuele schijf van 10 GB en een target dat alleen app01 mag benaderen:

```powershell
New-Item -Path C:\iSCSIVirtualDisks -ItemType Directory
New-IscsiVirtualDisk -Path C:\iSCSIVirtualDisks\Data01.vhdx -SizeBytes 10GB
New-IscsiServerTarget -TargetName Target-App01 -InitiatorIds "IPAddress:192.168.10.20"
Add-IscsiVirtualDiskTargetMapping -TargetName Target-App01 -Path C:\iSCSIVirtualDisks\Data01.vhdx
```

3. Controleer met `Get-IscsiServerTarget` dat de schijf aan het target hangt.
4. Controleer of TCP-poort 3260 op stor01 bereikbaar is. De firewallregels voor iSCSI worden bij de rolinstallatie aangemaakt.

Voer daarna op app01 uit:

```powershell
Set-Service MSiSCSI -StartupType Automatic
Start-Service MSiSCSI
New-IscsiTargetPortal -TargetPortalAddress 192.168.10.10
Get-IscsiTarget
Connect-IscsiTarget -NodeAddress <IQN uit Get-IscsiTarget> -IsPersistent $true
```

5. Zet de nieuwe schijf online, initialiseer hem en maak er een volume van:

```powershell
Get-Disk | Where-Object PartitionStyle -eq 'RAW' | Initialize-Disk -PartitionStyle GPT -PassThru |
  New-Partition -AssignDriveLetter -UseMaximumSize | Format-Volume -FileSystem NTFS -NewFileSystemLabel iSCSI01
```

## Beoordelingscriteria

- Het target laat alleen het IP-adres van app01 toe.
- De verbinding is persistent: ze staat er na een herstart nog.
- Je legt uit waarom een iSCSI-schijf geen deelmap is: app01 ziet een blokapparaat en beheert zelf het bestandssysteem.
- Je benoemt dat twee servers niet tegelijk naar hetzelfde NTFS-volume mogen schrijven zonder clustering.

## Controle achteraf

Voer `Get-IscsiSession` uit op app01 (IsConnected moet True zijn) en `Get-Volume -FileSystemLabel iSCSI01`. Start app01 opnieuw op en controleer dat het volume terugkomt.
---
id: oefenopdracht-wsrv-dhcp-failover-testen
title: Oefenopdracht: DHCP-failover tussen twee servers instellen en uitval van één server testen
category: oefenopdrachten
subcategory: windows-server
description: De student configureert een failoverrelatie en toont aan dat clients een adres blijven krijgen als één server uitvalt.
kind: template
platform: Windows Server
difficulty: gevorderd
tech: [Windows Server, DHCP, PowerShell]
tags: [oefenopdracht, oefening, dhcp, failover, loadbalance, hotstandby]
labs: [Twee Windows Server-VM's met de DHCP-rol (dhcp01 en dhcp02), een Windows-client in hetzelfde netwerk, een actieve scope 192.168.10.0/24]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt een DHCP-scope redundant, zodat clients ook adressen krijgen als één server uitvalt. Je bewijst dat met een test.

## De opdracht

1. Controleer op dhcp01 dat de scope actief is: `Get-DhcpServerv4Scope`. Op dhcp02 staat de rol wel, maar de scope nog niet.
2. Maak de failoverrelatie in de modus load balance (50/50):

```powershell
Add-DhcpServerv4Failover -ComputerName dhcp01 -PartnerServer dhcp02 -Name dhcp01-dhcp02 `
  -ScopeId 192.168.10.0 -LoadBalancePercent 50 -SharedSecret "<wachtwoord>"
```

3. Controleer de relatie op beide servers met `Get-DhcpServerv4Failover` en kijk of de scope nu ook op dhcp02 staat.
4. Laat de client een adres vernieuwen: `ipconfig /release` en daarna `ipconfig /renew`. Noteer met `ipconfig /all` welke server het adres uitdeelde.
5. Zet de DHCP-service op dhcp01 stil: `Stop-Service DHCPServer`.
6. Herhaal `ipconfig /release` en `ipconfig /renew` op de client. De client moet een adres van dhcp02 krijgen.
7. Start de service op dhcp01 weer en controleer de status met `Get-DhcpServerv4Failover`.

Optioneel: verwijder de relatie en maak ze opnieuw in de modus hot standby met `-ServerRole Active` en `-ReservePercent 10`. Leg het verschil uit.

## Beoordelingscriteria

- De relatie bestaat op beide servers met dezelfde scope.
- De client krijgt een geldig adres terwijl dhcp01 uit staat.
- Je legt uit dat het gedeelde geheim de communicatie tussen de partners beveiligt en niet in documentatie hoort.
- Je legt uit dat het adresbereik gesplitst wordt: bij load balance deelt elke server een deel van de adressen uit.

## Controle achteraf

Controleer in de leaselijst (`Get-DhcpServerv4Lease -ScopeId 192.168.10.0`) dat de lease van de client op beide servers zichtbaar is. Met `Invoke-DhcpServerv4FailoverReplication -ComputerName dhcp01` dwing je een replicatie van de configuratie af.
---
id: oefenopdracht-wsrv-dns-aging-scavenging
title: Oefenopdracht: Verouderde DNS-records opruimen met aging en scavenging
category: oefenopdrachten
subcategory: windows-server
description: De student schakelt aging in op een zone, stelt de intervallen in en controleert welke records worden opgeruimd.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [Windows Server, DNS, PowerShell]
tags: [oefenopdracht, oefening, dns, aging, scavenging, records]
labs: [Windows Server-VM als domeincontroller en DNS-server voor lab.local]
wp: [B1-K2-W1]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Computers die verdwijnen laten hun DNS-records achter. Je laat de DNS-server verouderde dynamische records zelf opruimen en begrijpt waarom dat niet direct gebeurt.

## De opdracht

> Waarschuwing: scavenging verwijdert records definitief. Zet de intervallen niet te kort in een productieomgeving, anders verdwijnen records van computers die nog bestaan maar even niet vernieuwen.

1. Bekijk de huidige instelling van de zone en de server:

```powershell
Get-DnsServerZoneAging -Name lab.local
Get-DnsServerScavenging
```

2. Schakel aging in op de zone en stel de intervallen in:

```powershell
Set-DnsServerZoneAging -Name lab.local -Aging $true `
  -RefreshInterval 7.00:00:00 -NoRefreshInterval 7.00:00:00
```

3. Schakel scavenging in op de server, één keer per week:

```powershell
Set-DnsServerScavenging -ScavengingState $true -ScavengingInterval 7.00:00:00
```

4. Maak een testrecord en een statisch record:

```powershell
Add-DnsServerResourceRecordA -ZoneName lab.local -Name test-dyn -IPv4Address 192.168.10.99 -AgeRecord
Add-DnsServerResourceRecordA -ZoneName lab.local -Name test-stat -IPv4Address 192.168.10.98
```

5. Toon de tijdstempels:

```powershell
Get-DnsServerResourceRecord -ZoneName lab.local -RRType A | Select-Object HostName, Timestamp
```

6. Start de opruiming handmatig met `Start-DnsServerScavenging` en leg uit waarom test-dyn nog bestaat.

## Beoordelingscriteria

- Je legt uit dat een record pas verwijderbaar is na de refresh- plus de no-refresh-periode, hier dus 14 dagen.
- Je ziet dat test-stat geen tijdstempel heeft en dus nooit wordt opgeruimd.
- Je benoemt dat alleen records met een tijdstempel in aanmerking komen.

## Controle achteraf

`Get-DnsServerZoneAging -Name lab.local` toont AgingEnabled op True en de ingestelde intervallen. `Get-DnsServerScavenging` toont ScavengingState op True.
---
id: oefenopdracht-wsrv-event-forwarding-collector
title: Oefenopdracht: Gebeurtenissen van clients centraal verzamelen met Windows Event Forwarding
category: oefenopdrachten
subcategory: windows-server
description: De student richt een collector en een abonnement in en controleert dat gebeurtenissen van clients binnenkomen in Doorgestuurde gebeurtenissen.
kind: template
platform: Windows Server
difficulty: gevorderd
tech: [Windows Server, Windows Event Forwarding, WinRM, wecutil]
tags: [oefenopdracht, oefening, eventlog, forwarding, collector, abonnement]
labs: [Windows Server-VM als collector (col01), een domeinlid-client (pc01), beide in lab.local]
wp: [B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je verzamelt gebeurtenissen van een client op één centrale server, zodat je niet elke computer apart hoeft te openen.

## De opdracht

1. Zet op de collector (col01) de verzamelservice klaar:

```powershell
wecutil qc /q
```

2. Zet op de client (pc01) WinRM aan:

```powershell
winrm quickconfig -q
```

3. Voeg het computeraccount van de collector toe aan de lokale groep Event Log Readers op pc01, zodat de collector de logboeken mag lezen:

```powershell
Add-LocalGroupMember -Group "Event Log Readers" -Member "LAB\COL01$"
```

4. Maak op col01 in Logboeken (Event Viewer) onder Abonnementen een nieuw abonnement. Kies het type Door de collector geïnitieerd, voeg pc01 toe via Computers selecteren en kies als gebeurtenissen het logboek Toepassing.
5. Genereer op pc01 een testgebeurtenis:

```powershell
eventcreate /T INFORMATION /ID 100 /L APPLICATION /SO OEFEN /D "Testgebeurtenis voor forwarding"
```

6. Open op col01 het logboek Doorgestuurde gebeurtenissen (Forwarded Events) en zoek de gebeurtenis. Het kan enkele minuten duren.

## Beoordelingscriteria

- De bronclient staat in de lijst bij het abonnement en de status is actief.
- De testgebeurtenis staat in Doorgestuurde gebeurtenissen en toont pc01 als bron.
- Je legt uit waarom het computeraccount van de collector leesrechten nodig heeft en niet een gebruikersaccount.
- Je legt het verschil uit tussen door de collector geïnitieerd en door de bron geïnitieerd, dat met Group Policy wordt ingesteld voor veel computers.

## Controle achteraf

Controleer met `wecutil es` dat het abonnement bestaat en met `wecutil gr <naam van het abonnement>` de status van de bron. Staat er een fout, kijk dan eerst of WinRM op pc01 draait en of poort 5985 bereikbaar is.
---
id: oefenopdracht-wsrv-agdlp-groepen-nesten
title: Oefenopdracht: Afdelingsrechten inrichten door groepen te nesten volgens AGDLP
category: oefenopdrachten
subcategory: windows-server
description: De student maakt globale en domeinlokale groepen, nest ze correct en verleent rechten alleen aan de domeinlokale groep.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [Active Directory, PowerShell, NTFS, icacls]
tags: [oefenopdracht, oefening, agdlp, groepen, ntfs, rechten]
labs: [Windows Server-VM als domeincontroller en bestandsserver voor lab.local, twee testgebruikers]
wp: [B1-K2-W2]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je richt rechten op een map in volgens AGDLP: Accounts gaan in Globale groepen, die gaan in Domeinlokale groepen, en alleen die krijgen Permissions op de map.

## De opdracht

1. Maak per afdeling een globale groep en voor de map een domeinlokale groep:

```powershell
New-ADGroup -Name GG_Verkoop -GroupScope Global -GroupCategory Security -Path "OU=Groepen,DC=lab,DC=local"
New-ADGroup -Name DL_Verkoop_Wijzigen -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groepen,DC=lab,DC=local"
```

2. Nest de groepen en voeg een gebruiker toe:

```powershell
Add-ADGroupMember -Identity DL_Verkoop_Wijzigen -Members GG_Verkoop
Add-ADGroupMember -Identity GG_Verkoop -Members jdevries
```

3. Maak de map en verleen rechten alleen aan de domeinlokale groep:

```powershell
New-Item -Path D:\Data\Verkoop -ItemType Directory
icacls D:\Data\Verkoop /grant "LAB\DL_Verkoop_Wijzigen:(OI)(CI)M"
```

4. Test met een tweede gebruiker die niet in GG_Verkoop zit. Die moet toegang krijgen geweigerd.
5. Verplaats gebruiker jdevries uit GG_Verkoop naar een andere afdelingsgroep en leg uit wat er met de toegang gebeurt zonder dat je de map aanraakt.
6. Beantwoord: waarom ken je een gebruiker nooit rechtstreeks rechten op de map toe?

## Beoordelingscriteria

- Op de map staat geen enkele gebruiker of globale groep in de ACL, alleen de domeinlokale groep.
- De namen laten het type en het doel zien (GG_ en DL_).
- Je legt uit dat bij een wijziging alleen het groepslidmaatschap verandert.
- Je noemt dat een gebruiker opnieuw moet aanmelden voordat een nieuw lidmaatschap in zijn token staat.

## Controle achteraf

Toon met `icacls D:\Data\Verkoop` de ACL en met `Get-ADGroupMember DL_Verkoop_Wijzigen` en `Get-ADGroupMember GG_Verkoop` de nesting. Controleer als testgebruiker met `whoami /groups` dat de groep na een nieuwe aanmelding in het token staat.
---
id: oefenopdracht-wsrv-gpp-netwerkschijven-targeting
title: Oefenopdracht: Netwerkschijven toewijzen met Group Policy Preferences en itemniveaudoelen
category: oefenopdrachten
subcategory: windows-server
description: De student wijst per afdeling een stationsletter toe via een GPP-schijftoewijzing met item-level targeting op groepslidmaatschap.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [Group Policy, Group Policy Preferences, Active Directory]
tags: [oefenopdracht, oefening, gpp, stationsletter, targeting, groepsbeleid]
labs: [Domeincontroller met GPMC, bestandsserver fs01 met shares Verkoop en Administratie, Windows-client, groepen GG_Verkoop en GG_Administratie]
wp: [B1-K2-W2]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je geeft elke afdeling de eigen netwerkschijf, zonder per afdeling een aparte GPO of OU nodig te hebben. Het onderscheid maak je met item-level targeting.

## De opdracht

1. Maak in de Group Policy Management Console een GPO met de naam GPO-Stationsletters en koppel die aan de OU met de gebruikersaccounts.
2. Open de GPO voor bewerken: Gebruikersconfiguratie, Voorkeuren (Preferences), Windows-instellingen, Stationsmappen (Drive Maps).
3. Maak een nieuwe stationsmap:
   - Actie: Bijwerken (Update)
   - Locatie: `\\fs01\Verkoop`
   - Opnieuw verbinden: aan
   - Letter gebruiken: V
4. Open op het tabblad Common het selectievakje Item-level targeting, kies Targeting, voeg een Beveiligingsgroep toe en kies GG_Verkoop.
5. Maak op dezelfde manier een tweede stationsmap voor `\\fs01\Administratie` met letter A en groep GG_Administratie.
6. Meld je als testgebruiker aan, voer `gpupdate /force` uit en controleer met `net use` welke schijven er zijn.
7. Meld een gebruiker aan zonder een van beide groepen en controleer dat er geen schijf verschijnt.

## Beoordelingscriteria

- Elke afdeling ziet alleen de eigen schijf.
- Er is één GPO voor beide schijven, niet twee.
- Je legt uit waarom je actie Bijwerken kiest en niet Vervangen: Vervangen verwijdert de schijf eerst en maakt ze opnieuw aan.
- Je noemt dat de share- en NTFS-rechten zelf nog steeds bepalen of de gebruiker erbij mag.

## Controle achteraf

Voer `gpresult /r /scope user` uit en controleer of GPO-Stationsletters onder de toegepaste beleidsobjecten staat. Verandert een groepslidmaatschap, laat de gebruiker dan opnieuw aanmelden, want targeting leest de groepen uit het token.
---
id: oefenopdracht-wsrv-loopback-kioskcomputer
title: Oefenopdracht: Gebruikersinstellingen op een kioskcomputer afdwingen met loopbackverwerking
category: oefenopdrachten
subcategory: windows-server
description: De student past loopback in de vervangmodus toe zodat elke gebruiker op een kioskcomputer dezelfde beperkte omgeving krijgt.
kind: template
platform: Windows Server
difficulty: gevorderd
tech: [Group Policy, Active Directory, gpresult]
tags: [oefenopdracht, oefening, loopback, kiosk, groepsbeleid, gebruikersinstellingen]
labs: [Domeincontroller met GPMC, een client kiosk01 in de OU Kiosken, een gewone testgebruiker]
wp: [B1-K2-W2]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Gebruikersinstellingen volgen normaal de gebruiker, niet de computer. Met loopbackverwerking laat je de computer bepalen welke gebruikersinstellingen gelden, zodat iedereen die inlogt op kiosk01 dezelfde beperkte omgeving krijgt.

## De opdracht

1. Maak een OU Kiosken en verplaats het computeraccount kiosk01 erheen. De gebruikers blijven in hun eigen OU.
2. Maak een GPO met de naam GPO-Kiosk en koppel die aan de OU Kiosken.
3. Zet in de computerconfiguratie het beleid Configure user Group Policy loopback processing mode (onder Administrative Templates, System, Group Policy) op Enabled met de modus Replace.
4. Zet in dezelfde GPO onder Gebruikersconfiguratie twee beperkingen, bijvoorbeeld het verbergen van het Configuratiescherm en het uitschakelen van de opdrachtprompt.
5. Voer op kiosk01 `gpupdate /force` uit en meld opnieuw aan met een gewone gebruiker.
6. Controleer dat de beperkingen gelden, ook al horen ze niet bij de OU van die gebruiker.
7. Meld dezelfde gebruiker aan op een andere computer buiten de OU Kiosken. De beperkingen mogen daar niet gelden.

## Beoordelingscriteria

- De beperkingen gelden alleen op kiosk01.
- Je legt het verschil uit tussen Replace (alleen de gebruikersinstellingen van de computer-GPO's) en Merge (die van de gebruiker eerst, die van de computer erna en winnend bij conflict).
- Je legt uit waarom de loopbackinstelling in de computerconfiguratie staat en de beperkingen in de gebruikersconfiguratie.
- Je benoemt dat de gebruikers geen eigen GPO's op die computer meer krijgen in de modus Replace.

## Controle achteraf

Voer op kiosk01 `gpresult /h C:\rapport.html` uit en open het rapport. Onder Gebruikersinstellingen staat GPO-Kiosk bij de toegepaste objecten en bovenaan staat de loopbackmodus.
---
id: oefenopdracht-wsrv-nps-radius-wifi
title: Oefenopdracht: NPS inrichten als RADIUS-server voor WPA2-Enterprise in een lab
category: oefenopdrachten
subcategory: windows-server
description: De student koppelt een access point aan NPS en laat alleen leden van een AD-groep aanmelden op het draadloze netwerk.
kind: template
platform: Windows Server
difficulty: gevorderd
tech: [NPS, RADIUS, Active Directory, WPA2-Enterprise]
tags: [oefenopdracht, oefening, nps, radius, wifi, wpa2-enterprise]
labs: [Domeincontroller of lidserver met NPS, een access point met WPA2-Enterprise-ondersteuning (192.168.10.5), groep GG_Wifi, een servercertificaat voor NPS]
wp: [B1-K3-W2]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je laat gebruikers op het wifi-netwerk aanmelden met hun domeinaccount in plaats van met één gedeeld wachtwoord. Het access point vraagt NPS of de gebruiker erin mag.

## De opdracht

1. Installeer de rol:

```powershell
Install-WindowsFeature NPAS -IncludeManagementTools
```

2. Registreer de server in Active Directory: kies in de NPS-console met rechtermuisknop op NPS (Local) de optie Register server in Active Directory.
3. Voeg onder RADIUS Clients het access point toe met naam, IP-adres 192.168.10.5 en een gedeeld geheim. Gebruik een lang wachtwoord en noteer het niet in je opdracht, maar als `<wachtwoord>`.
4. Maak een netwerkbeleid met als voorwaarde Windows Groups = GG_Wifi en als machtiging Toegang verlenen.
5. Kies bij authenticatie Microsoft: Protected EAP (PEAP) en selecteer het servercertificaat van NPS.
6. Stel op het access point NPS in als RADIUS-server en gebruik hetzelfde geheim. Standaard gebruikt RADIUS UDP-poort 1812 voor authenticatie en 1813 voor accounting. Controleer of de firewall van de server die toestaat.
7. Maak verbinding met een lid van GG_Wifi en daarna met een gebruiker buiten die groep.

## Beoordelingscriteria

- Alleen leden van GG_Wifi komen op het netwerk.
- Het geheim op het access point en in NPS is gelijk.
- Je legt uit waarom een servercertificaat nodig is: de client controleert daarmee dat hij met de juiste server praat.
- Je zoekt in het beveiligingslogboek van de NPS-server de gebeurtenissen 6272 (toegang verleend) en 6273 (toegang geweigerd).

## Controle achteraf

Toon met `Get-WinEvent -FilterHashtable @{LogName='Security'; Id=6272,6273} -MaxEvents 10` de laatste pogingen. Bij 6273 staat de reden van de weigering in de tekst van de gebeurtenis.
---
id: oefenopdracht-wsrv-kerberos-klist-groepswijziging
title: Oefenopdracht: Kerberos-tickets bekijken en vernieuwen met klist na een groepswijziging
category: oefenopdrachten
subcategory: windows-server
description: De student verklaart waarom een nieuw groepslidmaatschap pas na een nieuw ticket werkt en dwingt dat af met klist purge.
kind: template
platform: Windows Server
difficulty: gevorderd
tech: [Kerberos, klist, Active Directory, PowerShell]
tags: [oefenopdracht, oefening, kerberos, klist, ticket, groepslidmaatschap]
labs: [Domeincontroller, bestandsserver fs01 met een share die alleen GG_Projecten mag lezen, een domeinclient, testgebruiker jdevries]
wp: [B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een beheerder voegt een gebruiker aan een groep toe, maar de gebruiker krijgt nog steeds geen toegang. Je verklaart dat met Kerberos-tickets en lost het op zonder volledig opnieuw te hoeven opstarten.

## De opdracht

1. Meld jdevries aan op de client. Open `\\fs01\Projecten`. Je krijgt toegang geweigerd, want jdevries zit nog niet in GG_Projecten.
2. Bekijk de tickets:

```text
klist
klist tgt
```

Noteer de ticket-granting ticket (TGT) en het service-ticket voor fs01 (cifs/fs01...), inclusief de eindtijd.

3. Voeg op de domeincontroller de gebruiker toe aan de groep:

```powershell
Add-ADGroupMember -Identity GG_Projecten -Members jdevries
```

4. Probeer de share opnieuw te openen zonder opnieuw aan te melden. Dat kan nog steeds mislukken.
5. Vernieuw de tickets op de client:

```text
klist purge
```

6. Open de share opnieuw. De client vraagt nu een nieuw ticket aan en de toegang moet werken.
7. Voer `whoami /groups` uit. Je ziet dat de groep daar nog niet staat: het token van je lokale sessie is bij het aanmelden gemaakt. Meld af en aan om dat te vernieuwen.

## Beoordelingscriteria

- Je legt uit dat de groepen van de gebruiker in het ticket staan en dat het ticket pas verloopt op de eindtijd (standaard tien uur).
- Je verklaart het verschil tussen het Kerberos-ticket voor toegang tot een share en het lokale token van de sessie.
- Je noemt dat afmelden en aanmelden altijd werkt als `klist purge` niet genoeg is.

## Controle achteraf

Voer `klist` opnieuw uit. De starttijd van het service-ticket voor fs01 is nieuwer dan bij stap 2. Als de toegang nog niet werkt, controleer dan met `Get-ADPrincipalGroupMembership jdevries` of de groepswijziging op de domeincontroller staat.
---
id: oefenopdracht-vlsm-adresplan-afdelingen
title: Oefenopdracht: Een VLSM-adresplan maken voor afdelingen van verschillende grootte
category: oefenopdrachten
subcategory: netwerken
description: De student verdeelt één adresblok zonder verspilling over afdelingen en WAN-koppelingen met elk een passend subnetmasker.
kind: template
platform: Netwerk
difficulty: gemiddeld
tech: [IPv4, VLSM, subnetting]
tags: [oefenopdracht, oefening, vlsm, subnetting, adresplan, ipv4]
labs: [Papier of spreadsheet, optioneel Cisco Packet Tracer]
wp: [B1-K1-W1]
status: general
source: Cisco Networking Academy | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je verdeelt één adresblok over netwerken van verschillende grootte. Elk netwerk krijgt een eigen masker dat past bij het aantal hosts, zodat er weinig adressen verloren gaan.

## De opdracht

Je krijgt blok 192.168.10.0/24 en deze eisen:

| Netwerk | Benodigde hosts |
|---|---|
| Verkoop | 60 |
| Administratie | 28 |
| ICT | 12 |
| Directie | 5 |
| WAN-koppeling 1 | 2 |
| WAN-koppeling 2 | 2 |

1. Sorteer de netwerken van groot naar klein.
2. Bepaal per netwerk de kleinste prefixlengte. Een subnet heeft 2^n - 2 bruikbare hosts, waarbij n het aantal hostbits is.
3. Wijs de subnetten achter elkaar toe, beginnend bij het begin van het blok, zonder overlap.
4. Vul per subnet het netwerkadres, het subnetmasker, het eerste en laatste hostadres en het broadcastadres in.
5. Noteer welk deel van het blok overblijft voor groei.
6. Wijs voor elke WAN-koppeling de twee adressen toe aan de routers.

## Beoordelingscriteria

- Geen enkel subnet overlapt een ander.
- Elk subnet is groot genoeg, maar niet onnodig groter.
- De netwerkadressen vallen op een grens die bij het masker past.
- Je legt uit waarom je met het grootste netwerk begint: grote blokken moeten op hun grens uitgelijnd zijn.

## Controle achteraf

Vergelijk met deze uitwerking:

| Netwerk | Adres | Masker | Hosts | Broadcast |
|---|---|---|---|---|
| Verkoop | 192.168.10.0/26 | 255.255.255.192 | .1 - .62 | .63 |
| Administratie | 192.168.10.64/27 | 255.255.255.224 | .65 - .94 | .95 |
| ICT | 192.168.10.96/28 | 255.255.255.240 | .97 - .110 | .111 |
| Directie | 192.168.10.112/29 | 255.255.255.248 | .113 - .118 | .119 |
| WAN 1 | 192.168.10.120/30 | 255.255.255.252 | .121 - .122 | .123 |
| WAN 2 | 192.168.10.124/30 | 255.255.255.252 | .125 - .126 | .127 |

Het bereik 192.168.10.128/25 blijft vrij voor groei.
