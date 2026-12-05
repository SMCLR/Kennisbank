---
id: ad-delegation-of-control-ou
title: Active Directory: beheer delegeren op een OU (Delegation of Control)
category: windows-server
subcategory: Active Directory
description: Beperkte beheertaken, zoals wachtwoorden resetten, op een OU delegeren aan een groep zonder die groep Domain Admin te maken, en de gedelegeerde rechten controleren.
kind: procedure
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022; wizard-tekst kan per versie licht verschillen
difficulty: gemiddeld
tech: [Active Directory, PowerShell, ACL]
tags: [delegation of control, delegatie, ou, organizational unit, wachtwoord resetten, helpdesk, least privilege, minimale rechten, acl, Get-Acl, delegate control wizard, security, ad rechten]
wp: [B1-K2-W1, P2-K1-W1]
related: [gpo-ontwerp-ou-structuur-richtlijnen, gpo-security-filtering-delegatie, ad-gebruikers-groepen-powershell, ad-tiering-model-admin-hardening, ad-adminsdholder-admincount]
rights: Domain Admin of eigenaar van de OU om rechten te wijzigen
status: official
source: Microsoft Learn - ActiveDirectory module | https://learn.microsoft.com/en-us/powershell/module/activedirectory/ | official | niet live gecontroleerd
---
## Doel

Met delegatie geef je een groep precies de rechten die nodig zijn op een deel van de directory, bijvoorbeeld de servicedesk het recht om wachtwoorden te resetten op de OU met gebruikers van een vestiging. Zo hoeft niemand lid te zijn van Domain Admins voor routinewerk.

## Wanneer gebruik je dit?

- De servicedesk moet wachtwoorden resetten en accounts ontgrendelen, maar geen groepen of GPO's beheren.
- Een locatiebeheerder mag gebruikers aanmaken in een eigen OU.
- Je wilt eerst de huidige delegaties van een OU inzien voor een audit.

## Procedure

1. Maak (indien nodig) een beveiligingsgroep voor de beheerders, bijvoorbeeld `GG-Servicedesk`, en een OU, bijvoorbeeld `OU=Gebruikers,OU=Amsterdam,DC=contoso,DC=local`.
2. Open Active Directory Users and Computers; zet via Beeld de optie Geavanceerde functies aan als je ook de beveiligingstab wilt zien.
3. Rechtsklik de OU, kies Delegate Control en kies de groep (geen losse gebruikers).
4. Kies een taak uit de lijst, zoals Reset user passwords and force password change at next logon, of kies een aangepaste taak.
5. Rond de wizard af en controleer het resultaat.

Controleer de huidige rechten op de OU (alleen lezen). De ActiveDirectory-module levert de `AD:`-schijf.

```powershell safe
Import-Module ActiveDirectory
(Get-Acl -Path 'AD:\OU=Gebruikers,OU=Amsterdam,DC=contoso,DC=local').Access |
  Where-Object { $_.IdentityReference -like 'CONTOSO\GG-*' } |
  Select-Object IdentityReference, ActiveDirectoryRights, AccessControlType, IsInherited
```

Maak de groep aan als die nog niet bestaat.

```powershell change
New-ADGroup -Name 'GG-Servicedesk' -GroupScope Global -GroupCategory Security -Path 'OU=Groepen,DC=contoso,DC=local' -Description 'Servicedesk: wachtwoord reset Amsterdam'
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| Delegate Control wizard | Schrijft ACE's (rechten) op het OU-object en erft ze door naar onderliggende objecten |
| Common task | Voorgedefinieerde set rechten, bijvoorbeeld wachtwoord resetten |
| Custom task | Zelf kiezen: objecttype en per eigenschap lezen of schrijven |
| `AD:`-schijf | PowerShell-provider om ACL's van AD-objecten te lezen |

## Voorbeeld

De groep `GG-Servicedesk` krijgt op `OU=Gebruikers,OU=Amsterdam` het recht Reset Password. De Get-Acl-opdracht toont dan regels zoals hieronder (voorbeelduitvoer; de exacte rechten hangen af van de gekozen taak).

```text output
IdentityReference      ActiveDirectoryRights AccessControlType IsInherited
-----------------      --------------------- ----------------- -----------
CONTOSO\GG-Servicedesk ExtendedRight         Allow             False
CONTOSO\GG-Servicedesk WriteProperty         Allow             False
```

## Veelvoorkomende fouten

- **Rechten werken niet op beheerdersaccounts.** Accounts in beschermde groepen (Domain Admins e.d.) krijgen via AdminSDHolder andere rechten; delegatie op de OU geldt daar niet.
- **Delegatie op een gebruiker in plaats van op een groep.** Onbeheersbaar; gebruik altijd een groep.
- **Overerving uitgeschakeld op een kind-OU.** De rechten komen daar niet aan; controleer `IsInherited` en de geavanceerde beveiligingsinstellingen.
- **Te brede taak gekozen.** Full Control op de OU geeft ook het recht om objecten te verwijderen.

## Controle achteraf

1. Log in als testlid van `GG-Servicedesk` en reset het wachtwoord van een testgebruiker in de OU.
2. Probeer hetzelfde buiten de OU: dat moet geweigerd worden.
3. Leg de delegatie vast in de documentatie (groep, OU, taken).

## Waarschuwingen

> [!WAARSCHUWING] Delegatie wijzigt ACL's in de directory. Ongedaan maken gaat niet met een knop; je moet de ACE's handmatig of per script verwijderen. Test eerst op een test-OU.

> [!TIP] Documenteer elke delegatie en review ze periodiek. Verouderde delegaties zijn een bekende bron van rechtenoverschot.

---
id: ad-offline-domain-join-djoin
title: Offline domain join met djoin en voorbereide computeraccounts
category: windows-server
subcategory: Active Directory
description: Een computeraccount vooraf aanmaken en met djoin een computer lid maken van het domein zonder directe verbinding met een domeincontroller.
kind: procedure
platform: Windows Server 2016/2019/2022, Windows 10/11
version: djoin bestaat sinds Windows 7 en Server 2008 R2
difficulty: gevorderd
tech: [Active Directory, CMD, PowerShell]
tags: [djoin, offline domain join, prestage, voorbereid computeraccount, provisioning, join zonder dc, unattend, new-adcomputer, domein lid maken, domain join, blob]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-domein-toetreden-add-computer, ad-secure-channel-diagnose, sysprep-generaliseren-windows, wds-mdt-deployment-concept]
rights: Domain Admin of delegatie om computeraccounts aan te maken; lokale beheerder op de te joinen computer
status: official
source: Microsoft Learn - djoin | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/djoin | official | niet live gecontroleerd
---
## Doel

Bij een offline domain join maak je op een computer met toegang tot het domein een computeraccount aan en schrijf je de joingegevens weg in een bestand (de blob). De doelcomputer laadt dat bestand en is daarna lid van het domein, zonder dat hij tijdens de join een domeincontroller hoeft te bereiken.

## Wanneer gebruik je dit?

- Massale uitrol via images, waarbij de installatie in een netwerk zonder verbinding met het domein draait.
- Een computer moet bij de eerste start al lid zijn van het domein.
- Je wilt het computeraccount vooraf in een specifieke OU hebben.

## Commando's

Provisioning op een computer met domeintoegang. Dit maakt het account in AD aan en schrijft de blob.

```cmd change admin
djoin /provision /domain contoso.local /machine PC-0142 /machineou "OU=Werkstations,OU=Amsterdam,DC=contoso,DC=local" /savefile C:\temp\pc-0142.txt
```

Op de doelcomputer de blob laden. De join wordt actief na een herstart.

```cmd change admin
djoin /requestodj /loadfile C:\temp\pc-0142.txt /windowspath %SystemRoot% /localos
```

Alleen een computeraccount vooraf aanmaken zonder blob (prestage) met PowerShell:

```powershell change
New-ADComputer -Name 'PC-0142' -SamAccountName 'PC-0142' -Path 'OU=Werkstations,OU=Amsterdam,DC=contoso,DC=local' -Enabled $true
```

Controle of het account bestaat:

```powershell safe
Get-ADComputer -Identity 'PC-0142' -Properties Created | Select-Object Name, DistinguishedName, Created
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `/provision` | Maakt het computeraccount en de blob |
| `/domain` | Domeinnaam |
| `/machine` | Naam van de computer |
| `/machineou` | OU voor het account (optioneel) |
| `/savefile` | Bestand waarin de blob wordt bewaard |
| `/requestodj` | Past de blob toe op de doelcomputer |
| `/loadfile` | Bestand met de blob |
| `/windowspath` | Pad naar de Windows-map van het offline image of `%SystemRoot%` |
| `/localos` | Doel is het draaiende besturingssysteem |

## Voorbeeld

Een beheerder provisiet `PC-0142`, kopieert `pc-0142.txt` naar de pc en voert `/requestodj` uit. Na een herstart is de computer lid van het domein en kunnen domeingebruikers inloggen.

## Verwachte uitvoer

Voorbeeld (de exacte tekst kan per versie en taal verschillen):

```text output
Provisioning the computer...
Computer provisioning completed successfully.
The operation completed successfully.
```

Na `/requestodj` meldt het commando dat een herstart nodig is om de wijziging door te voeren.

## Veelvoorkomende fouten

- **Blob niet toegepast.** Er is geen herstart gedaan; de join wordt pas actief na herstart.
- **Account bestaat al.** `/provision` weigert als de naam al in AD staat; verwijder het oude account of kies een andere naam.
- **Onvoldoende rechten.** Het aanmaken van computeraccounts vereist rechten op de OU.
- **Verkeerde klok.** Controleer na de eerste verbinding de tijd; zie het artikel over w32tm.

## Controle achteraf

1. Na herstart: `(Get-CimInstance Win32_ComputerSystem).Domain` toont het domein.
2. Controleer het account in AD en de juiste OU.
3. Verwijder het blobbestand: het bevat geheime sleutelmateriaal voor de computer.

## Waarschuwingen

> [!WAARSCHUWING] Het blobbestand bevat het machinewachtwoord en is gevoelig. Bewaar en verwijder het zorgvuldig en deel het niet via onbeveiligde kanalen.

> [!VERIFIEER] Controleer op jouw versie de exacte meldingen en opties met `djoin /?`.

---
id: ad-spn-setspn-beheer
title: Service Principal Names (SPN) beheren met setspn
category: windows-server
subcategory: Active Directory
description: SPN's opzoeken, toevoegen, verwijderen en dubbele SPN's opsporen met setspn, inclusief de PowerShell-variant.
kind: command
platform: Windows Server 2016/2019/2022
version: setspn is aanwezig op domeincontrollers en met RSAT
difficulty: gevorderd
tech: [Active Directory, Kerberos, CMD, PowerShell]
tags: [setspn, spn, service principal name, kerberos, duplicate spn, dubbele spn, serviceaccount, sql server spn, http spn, KRB_AP_ERR_MODIFIED, ServicePrincipalName]
wp: [B1-K2-W1, B1-K2-W2]
related: [kerberos-ntlm-authenticatie-klist, ad-gmsa-gebruik-beheren, ad-kerberoasting-asrep-delegation-hardening, ad-gebruikers-groepen-powershell]
rights: Lezen: domeingebruiker; schrijven: Domain Admin of schrijfrecht op het account
status: official
errorcodes: [KRB_AP_ERR_MODIFIED]
source: Microsoft Learn - setspn | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/setspn | official | niet live gecontroleerd
---
## Doel

Een SPN koppelt een service-instantie (bijvoorbeeld `MSSQLSvc/sql01.contoso.local:1433`) aan het account waaronder die service draait. Kerberos gebruikt dat om een ticket voor de juiste service uit te geven. Met `setspn` beheer je die koppeling.

## Wanneer gebruik je dit?

- Een service valt terug op NTLM of geeft Kerberos-fouten omdat de SPN ontbreekt of op het verkeerde account staat.
- Je zoekt dubbele SPN's, een veelvoorkomende oorzaak van `KRB_AP_ERR_MODIFIED`.
- Je gebruikt een eigen serviceaccount voor SQL Server, IIS of een andere service.

## Commando's

SPN's van een account tonen (alleen lezen):

```cmd safe
setspn -L CONTOSO\svc-sql
```

Zoeken welk account een bepaalde SPN heeft:

```cmd safe
setspn -Q MSSQLSvc/sql01.contoso.local:1433
```

Dubbele SPN's in het domein opsporen:

```cmd safe
setspn -X
```

SPN toevoegen. `-S` controleert eerst op duplicaten; gebruik die in plaats van `-A`.

```cmd change admin
setspn -S MSSQLSvc/sql01.contoso.local:1433 CONTOSO\svc-sql
```

SPN verwijderen:

```cmd danger admin
setspn -D MSSQLSvc/sql01.contoso.local:1433 CONTOSO\svc-sql
```

PowerShell, alleen lezen:

```powershell safe
Get-ADUser -Identity svc-sql -Properties ServicePrincipalName | Select-Object -ExpandProperty ServicePrincipalName
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-L` | Lijst SPN's van een account |
| `-Q` | Query: zoek een SPN in het forest |
| `-X` | Zoek dubbele SPN's |
| `-S` | Voeg SPN toe na controle op duplicaat |
| `-A` | Voeg toe zonder duplicaatcontrole |
| `-D` | Verwijder een SPN |

## Voorbeeld

SQL Server draait onder `CONTOSO\svc-sql` en clients krijgen NTLM. `setspn -L CONTOSO\svc-sql` toont geen `MSSQLSvc`-regel. Na `setspn -S` en een nieuwe aanmelding gebruikt de client Kerberos.

## Verwachte uitvoer

Voorbeelduitvoer van `-L`:

```text output
Registered ServicePrincipalNames for CN=svc-sql,OU=Service,DC=contoso,DC=local:
        MSSQLSvc/sql01.contoso.local:1433
```

## Veelvoorkomende fouten

- **Duplicate SPN.** Dezelfde SPN op twee accounts: Kerberos weigert. Verwijder de foute met `-D`.
- **Hostnaam anders dan in de SPN.** Een alias of load balancer-naam vraagt een eigen SPN.
- **Verouderd clientticket.** Na een wijziging: `klist purge` op de client en opnieuw proberen.
- **Geen rechten.** Voor schrijven heb je het recht Write servicePrincipalName nodig.

## Controle achteraf

1. `setspn -L` op het account toont de verwachte SPN.
2. `setspn -X` meldt geen duplicaten voor de service.
3. Op de client: `klist get MSSQLSvc/sql01.contoso.local:1433` levert een ticket.

## Waarschuwingen

> [!WAARSCHUWING] Het verwijderen van een SPN van een draaiende service breekt Kerberos-authenticatie meteen. Plan het en noteer de oorspronkelijke SPN's.

> [!INFO] Een gMSA registreert vaak zelf de SPN's; zie het artikel over gMSA.

---
id: ad-trusts-concept-nltest
title: Active Directory trusts: concept, typen en controle
category: windows-server
subcategory: Active Directory
description: Wat een domein- en forest-trust is, welke typen bestaan, en hoe je een trust controleert met Get-ADTrust en nltest.
kind: concept
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, CMD]
tags: [trust, forest trust, external trust, shortcut trust, vertrouwensrelatie, one-way, two-way, transitive, sid filtering, selective authentication, nltest, Get-ADTrust, domain trust]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-secure-channel-diagnose, kerberos-ntlm-authenticatie-klist, dns-forwarders-conditional-reverse-lookup, ad-functional-level-verhogen]
rights: Lezen: domeingebruiker; aanmaken of verwijderen: Enterprise Admin of Domain Admin in beide domeinen
status: official
source: Microsoft Learn - nltest | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/nltest | official | niet live gecontroleerd
---
## Doel

Een trust laat gebruikers van het ene domein of forest toegang krijgen tot resources in een ander, zonder dat ze daar een eigen account nodig hebben. Dit artikel legt de begrippen uit en toont hoe je een bestaande trust controleert.

## Wanneer gebruik je dit?

- Na een fusie of overname waarbij twee forests samen moeten werken.
- Bij migraties tussen domeinen waarbij beide kanten tijdelijk moeten samenwerken.
- Als toegang tot een share in een ander domein niet lukt en je de trust wilt verifieren.

## Begrippen

| Type | Kort |
| --- | --- |
| Parent-child | Automatisch, transitief, binnen een forest |
| Tree-root | Automatisch tussen domeinbomen in een forest |
| Shortcut | Handmatig binnen een forest om het authenticatiepad te verkorten |
| Forest | Tussen twee forestroots; transitief tussen alle domeinen |
| External | Tussen losse domeinen in verschillende forests; niet transitief |
| Realm | Naar een niet-Windows Kerberos-realm |

Richting: one-way of two-way. Bij een one-way trust vertrouwt het trusting-domein het trusted-domein; gebruikers uit het trusted-domein mogen dus bij resources in het trusting-domein.

## Commando's

Trusts van dit domein tonen:

```powershell safe
Get-ADTrust -Filter * | Select-Object Name, Direction, TrustType, ForestTransitive, SIDFilteringQuarantined, SelectiveAuthentication
```

Trusts via nltest:

```cmd safe
nltest /domain_trusts
```

Beveiligd kanaal naar het andere domein verifieren:

```cmd safe
nltest /sc_verify:fabrikam.local
```

## Parameters

| Eigenschap | Betekenis |
| --- | --- |
| `Direction` | Inbound, Outbound of BiDirectional |
| `ForestTransitive` | Of de trust een forest-trust is |
| `SIDFilteringQuarantined` | SID-filtering actief op een externe trust |
| `SelectiveAuthentication` | Alleen expliciet toegestane gebruikers mogen aanmelden |

## Voorbeeld

Contoso heeft Fabrikam overgenomen. Een forest-trust (two-way) maakt beide forests bereikbaar. DNS moet eerst werken: conditional forwarders naar elkaars zones zijn een voorwaarde.

```text output
Name           Direction     TrustType ForestTransitive
----           ---------     --------- ----------------
fabrikam.local BiDirectional Uplevel   True
```

## Veelvoorkomende fouten

- **Naamresolutie mislukt.** Zonder werkende DNS tussen de forests kan een trust niet worden aangemaakt; configureer conditional forwarders.
- **Tijdverschil.** Een klokverschil boven de Kerberos-tolerantie (standaard 5 minuten) breekt authenticatie.
- **Selectieve authenticatie zonder recht.** Gebruikers hebben op de resourceserver het recht Allowed to authenticate nodig.
- **Firewall.** Poorten voor Kerberos, LDAP, RPC en SMB tussen DC's moeten open staan.

## Controle achteraf

1. `nltest /sc_verify:<domein>` meldt een geslaagde verificatie.
2. Een testgebruiker uit het andere domein kan een testshare openen.
3. Beoordeel SID-filtering en selectieve authenticatie bewust.

## Waarschuwingen

> [!WAARSCHUWING] Een trust vergroot het aanvalsoppervlak. Beperk met selectieve authenticatie en laat SID-filtering aan staan, tenzij je bewust migreert.

> [!VERIFIEER] Het aanmaken van trusts (wizard in Active Directory Domains and Trusts of netdom) is hier niet uitgewerkt; controleer dat in de actuele documentatie voor productiegebruik.

---
id: ad-rodc-concept
title: Read-only domeincontroller (RODC): concept en gebruik
category: windows-server
subcategory: Active Directory
description: Wat een RODC is, wanneer je hem inzet op filialen, hoe de Password Replication Policy werkt en hoe je de status controleert.
kind: concept
platform: Windows Server 2016/2019/2022
version: RODC bestaat sinds Windows Server 2008
difficulty: gevorderd
tech: [Active Directory, PowerShell]
tags: [rodc, read-only domain controller, filiaal, branch office, password replication policy, prp, allowed rodc password replication group, denied rodc, krbtgt, staged install]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-extra-domeincontroller-toevoegen, ad-sites-and-services-subnetten, ad-gezondheidscheck-procedure, ad-domeincontroller-verwijderen-demoten]
rights: Domain Admin om een RODC te installeren of de PRP te wijzigen
status: official
source: Microsoft Learn - RODC deployment | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/rodc/rodc-deployment-overview | official | niet live gecontroleerd
---
## Doel

Een read-only domeincontroller bevat een alleen-lezen kopie van de AD-database. Hij is bedoeld voor locaties met beperkte fysieke beveiliging, bijvoorbeeld een klein filiaal. Wijzigingen worden niet op de RODC gemaakt maar op een schrijfbare DC.

## Wanneer gebruik je dit?

- Een vestiging zonder afgesloten serverruimte heeft toch lokale inlogsnelheid nodig.
- Je wilt voorkomen dat bij diefstal van de server alle wachtwoorden uit het domein in verkeerde handen komen.
- Een WAN-lijn is traag of onbetrouwbaar en lokale authenticatie is gewenst.

## Kernpunten

| Onderwerp | Uitleg |
| --- | --- |
| Alleen-lezen | AD-wijzigingen verlopen via een schrijfbare DC; de RODC repliceert alleen inkomend |
| Password Replication Policy (PRP) | Bepaalt van welke accounts wachtwoorden op de RODC mogen worden gecachet |
| Allowed RODC Password Replication Group | Accounts die gecachet mogen worden |
| Denied RODC Password Replication Group | Accounts die nooit gecachet worden (standaard o.a. beheerdersgroepen) |
| Eigen krbtgt | Elke RODC heeft een eigen `krbtgt_xxxxx`-account |
| Gedelegeerde lokale beheerder | Een gewone gebruiker kan lokaal beheerder zijn zonder domeinrechten |

## Commando's

Overzicht van alle DC's en welke alleen-lezen zijn:

```powershell safe
Get-ADDomainController -Filter * | Select-Object Name, Site, IsReadOnly, IsGlobalCatalog
```

Wachtwoorden die door een RODC zijn gecachet bekijken:

```powershell safe
Get-ADDomainControllerPasswordReplicationPolicyUsage -Identity RODC01 -RevealedAccounts
```

Een groep toevoegen aan de toegestane PRP-groep:

```powershell change
Add-ADGroupMember -Identity 'Allowed RODC Password Replication Group' -Members 'GG-Filiaal-Utrecht'
```

## Voorbeeld

Filiaal Utrecht heeft RODC01. Alleen de medewerkers van het filiaal zitten in een groep die lid is van Allowed RODC Password Replication Group. Het lokale beheerdersaccount staat bewust niet in de lijst.

```text output
Name   Site      IsReadOnly IsGlobalCatalog
----   ----      ---------- ---------------
DC01   Amsterdam      False            True
RODC01 Utrecht         True            True
```

## Veelvoorkomende fouten

- **Gebruikers kunnen niet inloggen als de WAN-link uitvalt.** Hun wachtwoord is niet gecachet; voeg ze toe aan de toegestane groep en laat ze eerst inloggen met verbinding.
- **Te veel gecachte accounts.** Dit verzwakt het voordeel van de RODC; houd de lijst klein.
- **Schrijvende toepassingen.** Toepassingen die in AD schrijven falen of verwijzen door naar een schrijfbare DC.
- **Geen schrijfbare DC bereikbaar.** Wachtwoordwijzigingen en nieuwe accounts lukken dan niet.

## Controle achteraf

1. `Get-ADDomainController` toont `IsReadOnly` op `True`.
2. Controleer de PRP en de lijst met gecachte accounts na uitrol.
3. Plaats de RODC in de juiste AD-site met bijbehorend subnet.

## Waarschuwingen

> [!WAARSCHUWING] Is een RODC gecompromitteerd, reset dan de wachtwoorden van de gecachte accounts. Bij verlies verwijder je de RODC-computeraccount in AD en kies je de optie om gecachte wachtwoorden te resetten.

> [!INFO] Een RODC-installatie kan in twee stappen: een beheerder maakt het account vooraf aan (staged), de lokale medewerker voltooit de installatie.

---
id: ad-schema-concept-adprep
title: Active Directory-schema: concept, versie en voorbereiding met adprep
category: windows-server
subcategory: Active Directory
description: Wat het AD-schema is, hoe je de schemaversie uitleest en wanneer het schema wordt uitgebreid voor een nieuwe Windows Server-versie.
kind: concept
platform: Windows Server 2016/2019/2022
version: objectVersion 87 voor Server 2016, 88 voor Server 2019 en 2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, CMD]
tags: [schema, active directory schema, adprep, forestprep, domainprep, schema master, schema admins, objectVersion, schemaversie, schema uitbreiden, rootdse, Get-ADRootDSE]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-fsmo-rollen-netdom-ntdsutil, ad-extra-domeincontroller-toevoegen, ad-functional-level-verhogen, windows-laps-cmdlets-beheer, ad-dc-migratie-2016-naar-2022]
rights: Schema Admins en Enterprise Admins voor uitbreidingen; lezen kan met een gewone domeinaccount
status: official
source: Microsoft Learn - adprep | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/adprep | official | niet live gecontroleerd
---
## Doel

Het schema definieert welke objectklassen (user, computer) en attributen in Active Directory bestaan. Het is forestbreed en wordt beheerd door de FSMO-rol Schema Master. Een nieuwe Windows Server-versie of een product zoals Exchange kan het schema uitbreiden.

## Wanneer gebruik je dit?

- Voordat je de eerste DC met een nieuwere Windows Server-versie toevoegt: controleer of het schema al nieuw genoeg is.
- Je moet weten of een product (LAPS, Exchange) zijn schemawijziging heeft doorgevoerd.
- Je zoekt de Schema Master.

## Commando's

Schemaversie uitlezen (alleen lezen):

```powershell safe
Get-ADObject (Get-ADRootDSE).schemaNamingContext -Property objectVersion | Select-Object -ExpandProperty objectVersion
```

Schema Master tonen:

```powershell safe
(Get-ADForest).SchemaMaster
```

Bij de promotie van de eerste DC met een nieuwere versie voert de wizard de voorbereiding vaak zelf uit als het account de juiste groepen heeft. Handmatig kan met `adprep` vanaf de installatiemedia, op de Schema Master:

```cmd change admin
D:\support\adprep\adprep.exe /forestprep
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `objectVersion` | Schemaversienummer; 69 = Server 2012 R2, 87 = Server 2016, 88 = Server 2019/2022 |
| `/forestprep` | Bereidt het forest voor; eenmalig, vereist Schema Admins en Enterprise Admins |
| `/domainprep` | Bereidt een domein voor (nieuwere versies doen dit vaak automatisch bij promotie) |

## Voorbeeld

Een bestaand domein draait op Server 2016-DC's (versie 87). Je voegt een Server 2022-DC toe. Tijdens de promotie wordt het schema opgewaardeerd naar 88 als het inloggende account de benodigde rechten heeft.

```text output
88
```

## Veelvoorkomende fouten

- **Geen Schema Admins-lidmaatschap.** De schema-upgrade faalt met een rechtenmelding.
- **Schema Master onbereikbaar.** Controleer met `netdom query fsmo` en herstel de verbinding of verplaats de rol.
- **Replicatie nog niet klaar.** Wacht tot het nieuwe schema overal is gerepliceerd voor je verder gaat.

## Controle achteraf

1. De schemaversie staat op het verwachte nummer.
2. `repadmin /replsummary` meldt geen fouten.
3. Verwijder tijdelijk toegevoegde leden uit Schema Admins.

## Waarschuwingen

> [!GEVAAR] Een schemawijziging is in principe niet terug te draaien. Maak vooraf een back-up van de systeemstatus van de Schema Master en test in een labomgeving.

> [!VERIFIEER] Controleer de versienummers per Windows Server-versie in de actuele Microsoft-documentatie voordat je ze als drempel gebruikt.

---
id: ad-lds-concept
title: Active Directory Lightweight Directory Services (AD LDS): concept
category: windows-server
subcategory: Active Directory
description: Wat AD LDS is, waarin het verschilt van AD DS en wanneer een onafhankelijke LDAP-map voor een applicatie handig is.
kind: concept
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [Active Directory, LDAP, PowerShell]
tags: [ad lds, adam, lightweight directory, ldap, instance, applicatiedirectory, application partition, ldaps, adamsync, directory service]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-ds-forest-installeren, windows-server-rollen-installeren, ldp-adsi-edit-concept, ad-schema-concept-adprep]
rights: Lokale beheerder voor installatie van de rol en instanties
status: unverified
source: Microsoft Learn - AD LDS | https://learn.microsoft.com/en-us/windows-server/identity/identity-and-access | unverified | niet live gecontroleerd
---
## Doel

AD LDS (voorheen ADAM) is een LDAP-directoryservice zonder de domeincontrollerfuncties van AD DS: geen domeinen, geen domeinlogon, geen groepsbeleid. Je draait meerdere onafhankelijke instanties op een server, elk met een eigen schema en eigen poorten.

## Wanneer gebruik je dit?

- Een applicatie heeft een LDAP-map nodig maar mag het bedrijfsbrede AD-schema niet wijzigen.
- Een extern gebruikersbestand moet gescheiden van het interne AD staan.
- Je wilt een testdirectory voor ontwikkelaars.

## Verschillen met AD DS

| Onderwerp | AD DS | AD LDS |
| --- | --- | --- |
| Doel | Domeinidentiteit en beheer | Applicatiedirectory via LDAP |
| Instanties per server | Een per DC | Meerdere |
| Schema | Een per forest | Een per instantie |
| Groepsbeleid | Ja | Nee |
| Rol als DC | Ja | Nee |

## Commando's

Rol installeren (de functienaam is `ADLDS`):

```powershell change admin
Install-WindowsFeature -Name ADLDS -IncludeManagementTools
```

Controleren of de rol is geinstalleerd:

```powershell safe
Get-WindowsFeature -Name ADLDS
```

Daarna maak je een instantie met de AD LDS Setup Wizard. Je kiest instantienaam, poorten, applicatiepartitie en schemabestanden.

## Voorbeeld

Een webapplicatie slaat externe accounts op in een eigen LDS-instantie. De applicatie bindt met een LDAP-account uit die instantie, niet met domeingebruikers.

```text output
Display Name                                         Name  Install State
------------                                         ----  -------------
[X] Active Directory Lightweight Directory Services  ADLDS     Installed
```

## Veelvoorkomende fouten

- **Poortconflict.** Op een domeincontroller zijn 389 en 636 al in gebruik; kies andere poorten voor de instantie.
- **Onversleutelde LDAP.** Gebruik LDAPS met een certificaat voor wachtwoorden.
- **Verkeerde verwachting.** AD LDS geeft geen domeinlogon op Windows-computers.

## Controle achteraf

1. De instantie staat als service in `services.msc`.
2. Verbind met ldp.exe of ADSI Edit op de juiste poort.
3. Controleer de back-up van de instantie (bestanden in de datamap).

## Waarschuwingen

> [!VERIFIEER] Instantie-aanmaak, synchronisatie met AD (adamsync) en back-upopties zijn hier niet uitgewerkt; raadpleeg de actuele documentatie bij een echte uitrol.

> [!LET OP] AD LDS-instanties en hun beheerdersaccounts vallen buiten het gewone AD-beheer; neem ze op in je patch- en back-upbeleid.

---
id: dsquery-dsget-versus-powershell
title: dsquery en dsget versus PowerShell: oude AD-commando's vertalen
category: windows-server
subcategory: Active Directory
description: De klassieke dsquery- en dsget-commando's herkennen en omzetten naar de ActiveDirectory-cmdlets, met voorbeelden voor veelgebruikte zoekopdrachten.
kind: reference
platform: Windows Server 2016/2019/2022
version: dsquery blijft aanwezig; nieuwe scripts gebruiken liever PowerShell
difficulty: gemiddeld
tech: [Active Directory, CMD, PowerShell]
tags: [dsquery, dsget, dsmod, dsadd, dsrm, ldap filter, get-aduser, get-adcomputer, search-adaccount, oude scripts, legacy, vertalen, inactive]
wp: [B1-K2-W1, B1-K2-W2]
related: [ad-gebruikers-groepen-powershell, ad-verouderde-accounts-computers-opruimen, rsat-installeren-windows-server, powershell-ad-rapportage-script]
rights: Lezen: domeingebruiker
status: official
source: Microsoft Learn - dsquery | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dsquery | official | niet live gecontroleerd
source: Microsoft Learn - Get-ADUser | https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-aduser | official | niet live gecontroleerd
---
## Doel

Oudere scripts en handleidingen gebruiken `dsquery` en `dsget`. Deze referentie laat zien hoe je ze herkent en vervangt door de cmdlets uit de ActiveDirectory-module, die objecten teruggeven en makkelijker te combineren zijn.

## Wanneer gebruik je dit?

- Je neemt een oud beheerscript over en wilt het moderniseren.
- Je zoekt snel een eenmalig antwoord op een server waar de module ontbreekt.

## Vertaaltabel

| Doel | dsquery/dsget | PowerShell |
| --- | --- | --- |
| Gebruiker zoeken op naam | `dsquery user -name "jan*"` | `Get-ADUser -Filter "Name -like 'jan*'"` |
| Eigenschap tonen | `dsquery user -name jan*` met `dsget user -email` | `Get-ADUser -Filter ... -Properties mail` |
| Inactieve computers | `dsquery computer -inactive 8` | `Search-ADAccount -ComputersOnly -AccountInactive -TimeSpan 56.00:00:00` |
| Groepsleden | `dsquery group -name Sales` met `dsget group -members` | `Get-ADGroupMember -Identity Sales` |
| Alles in een OU | `dsquery * "OU=X,DC=contoso,DC=local"` | `Get-ADObject -SearchBase "OU=X,DC=contoso,DC=local" -Filter *` |

## Commando's

Klassiek, alleen lezen:

```cmd safe
dsquery user -name "jan*"
```

Gebruikers met hun e-mailadres via een pijplijn:

```cmd safe
dsquery user -name "jan*" | dsget user -samid -email
```

PowerShell-equivalent:

```powershell safe
Get-ADUser -Filter "Name -like 'jan*'" -Properties mail | Select-Object SamAccountName, Name, mail
```

Computers die 8 weken niet zijn aangemeld:

```powershell safe
Search-ADAccount -ComputersOnly -AccountInactive -TimeSpan 56.00:00:00 | Select-Object Name, LastLogonDate
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-Filter` | PowerShell-filter (geen LDAP-syntaxis) |
| `-LDAPFilter` | LDAP-filter als je dat wilt hergebruiken |
| `-SearchBase` | Zoek binnen een OU |
| `-Properties` | Extra attributen ophalen |
| `-inactive N` | dsquery: aantal weken zonder aanmelding |

## Voorbeeld

Een script uit 2012 zocht met `dsquery computer -inactive 12` verlopen computers. Je vervangt dit door `Search-ADAccount` en schrijft het resultaat naar CSV voor review.

## Veelvoorkomende fouten

- **Aanhalingstekens bij DN's.** In CMD zijn DN's met spaties tussen aanhalingstekens nodig.
- **`-Filter` met verkeerde syntaxis.** PowerShell verwacht eigen operatoren (`-eq`, `-like`), geen LDAP-notatie.
- **LastLogonDate als verse waarde.** Dit komt van `lastLogonTimestamp` en loopt tot ongeveer 14 dagen achter.
- **Module ontbreekt.** Installeer RSAT of de AD-PowerShell-module.

## Controle achteraf

1. Vergelijk het aantal resultaten van oud en nieuw commando.
2. Laat bij verwijderacties altijd eerst een lijst zien en gebruik `-WhatIf`.

## Waarschuwingen

> [!LET OP] De commando's `dsmod`, `dsadd` en `dsrm` wijzigen of verwijderen objecten. Behandel ze als wijzigend of destructief en gebruik waar mogelijk de cmdlets met `-WhatIf`.

> [!VERIFIEER] Controleer de exacte parameters met `dsquery /?` op jouw server voordat je oude scripts ongewijzigd uitvoert.

---
id: ldp-adsi-edit-concept
title: ldp.exe en ADSI Edit: LDAP-objecten inspecteren
category: windows-server
subcategory: Active Directory
description: Wat ldp.exe en ADSI Edit doen, wanneer je ze gebruikt voor het inspecteren van AD-attributen en welke risico's het wijzigen van attributen heeft.
kind: concept
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [Active Directory, LDAP]
tags: [ldp, adsi edit, adsiedit.msc, ldp.exe, ldap, attributen, distinguishedName, rootdse, naming context, ldaps, 636, 3268, global catalog]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-lds-concept, ad-schema-concept-adprep, ad-tombstone-lingering-objects, ad-gezondheidscheck-procedure]
rights: Lezen kan met een domeinaccount; wijzigen vereist passende AD-rechten
status: unverified
source: Microsoft Learn - Windows Server administration | https://learn.microsoft.com/en-us/windows-server/administration/ | unverified | niet live gecontroleerd
---
## Doel

`ldp.exe` is een LDAP-client voor het verbinden, binden, zoeken en bekijken van directory-objecten. ADSI Edit (`adsiedit.msc`) is een MMC-snap-in die dezelfde laag grafisch toont, inclusief verborgen attributen en partities.

## Wanneer gebruik je dit?

- Je wilt een attribuut zien dat Active Directory Users and Computers niet toont.
- Je test of LDAP en LDAPS bereikbaar zijn.
- Je onderzoekt de configuratie- of schemapartitie.

## Werkwijze

1. Start `ldp.exe` en kies Connection, Connect. Gebruik poort 389 (LDAP), 636 (LDAPS) of 3268/3269 (Global Catalog).
2. Kies Connection, Bind en meld aan met de huidige gebruiker of expliciete gegevens.
3. Gebruik View, Tree om een base DN te kiezen, of Browse, Search voor een filter.
4. Voor ADSI Edit: Action, Connect to, kies een well-known naming context (Default, Configuration of Schema).

Alleen lezen, via PowerShell dezelfde basisinformatie ophalen:

```powershell safe
Get-ADRootDSE | Select-Object defaultNamingContext, configurationNamingContext, schemaNamingContext, dnsHostName
```

Een object met alle attributen tonen:

```powershell safe
Get-ADObject -Identity 'CN=Jan de Vries,OU=Gebruikers,DC=contoso,DC=local' -Properties *
```

LDAPS-bereikbaarheid controleren:

```powershell safe
Test-NetConnection -ComputerName dc01.contoso.local -Port 636
```

## Parameters

| Poort | Gebruik |
| --- | --- |
| 389 | LDAP |
| 636 | LDAP over TLS (LDAPS) |
| 3268 | Global Catalog |
| 3269 | Global Catalog over TLS |

## Voorbeeld

Een applicatie kan niet binden via LDAPS. Je verbindt in ldp.exe met `dc01.contoso.local` op poort 636 met SSL aan. Een fout bij het verbinden wijst op een ontbrekend of onbetrouwbaar DC-certificaat.

## Veelvoorkomende fouten

- **Cannot open connection.** Poort geblokkeerd of LDAPS niet geconfigureerd op de DC.
- **Bind mislukt.** Verkeerde gebruikersnaamnotatie of een client die LDAP-signing niet ondersteunt.
- **ADSI Edit toont niets.** Er is geen verbinding naar een naming context gemaakt.

## Controle achteraf

1. Je hebt alleen gelezen; controleer dat er niets is gewijzigd.
2. Noteer gevonden attributen voor je ticket.

## Waarschuwingen

> [!GEVAAR] ADSI Edit en ldp.exe laten je alle attributen wijzigen, ook kritieke. Een verkeerde waarde kan accounts of replicatie breken en is vaak niet terug te draaien. Wijzig alleen met een goedgekeurd plan en een recente back-up.

> [!VERIFIEER] Menu-opties en tekst kunnen per Windows-versie verschillen; dit artikel is niet live gecontroleerd.

---
id: ad-tombstone-lingering-objects
title: Tombstone-levensduur en lingering objects in Active Directory
category: windows-server
subcategory: Active Directory
description: Wat de tombstone-levensduur is, waarom een DC die langer offline is dan die termijn gevaarlijk is, en hoe je de waarde uitleest.
kind: concept
platform: Windows Server 2016/2019/2022
version: standaardwaarde 180 dagen in nieuwere forests
difficulty: gevorderd
tech: [Active Directory, PowerShell, CMD]
tags: [tombstone, tombstone lifetime, tombstoneLifetime, lingering objects, garbage collection, verwijderde objecten, usn rollback, replicatie, 8614, 1388, 1988, strict replication, deleted objects]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-recycle-bin-objecten-herstellen, ad-replicatie-repadmin-dcdiag, ad-systemstate-backup-authoritative-restore, ad-gezondheidscheck-procedure]
rights: Lezen: domeingebruiker; wijzigen: Enterprise Admin
status: official
errorcodes: [1388, 1988, 8614]
source: Microsoft Learn - Lingering objects | https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/replication-error-1388-1988 | official | niet live gecontroleerd
---
## Doel

Wordt een object in AD verwijderd, dan blijft een tombstone (een afgeschermd restant) staan zodat die verwijdering naar alle DC's kan repliceren. Pas na de tombstone-levensduur ruimt de garbage collection het op. Is een DC langer van het netwerk dan die termijn, dan kan hij verwijderde objecten behouden: lingering objects.

## Wanneer gebruik je dit?

- Een DC of een back-up is langer dan enkele maanden offline geweest.
- Replicatie meldt fout 8614 of gebeurtenissen 1388/1988.
- Je wilt weten hoe lang een back-up bruikbaar is voor herstel.

## Commando's

Tombstone-levensduur uitlezen (de waarde kan leeg zijn; leeg betekent de standaard van het besturingssysteem):

```powershell safe
$cfg = (Get-ADRootDSE).configurationNamingContext
Get-ADObject -Identity "CN=Directory Service,CN=Windows NT,CN=Services,$cfg" -Properties tombstoneLifetime | Select-Object tombstoneLifetime
```

Replicatiefouten zien:

```cmd safe
repadmin /showrepl * /errorsonly
```

Meer over lingering objects: `repadmin /removelingeringobjects` en `repadmin /replsummary`. Het verwijderen is ingrijpend en wordt hier alleen als concept genoemd.

## Parameters

| Begrip | Betekenis |
| --- | --- |
| `tombstoneLifetime` | Aantal dagen dat een tombstone bewaard blijft |
| Garbage collection | Periodiek proces dat verlopen tombstones opruimt |
| Lingering object | Object dat nog op een DC staat terwijl het elders is verwijderd en opgeruimd |
| Strict replication consistency | Blokkeert replicatie van objecten waarvan de oorsprong ontbreekt |

## Voorbeeld

DC03 stond door een defect 200 dagen uit. De tombstone-levensduur is 180 dagen. Zet je hem terug, dan kan hij verwijderde gebruikers terugbrengen. Veilig is: DC demoten met geforceerde verwijdering en schoon opnieuw promoveren.

## Veelvoorkomende fouten

- **Oude VM-snapshot terugzetten.** Dit kan USN-rollback veroorzaken; gebruik alleen VM-generation-ID-ondersteunde hypervisors.
- **Back-up ouder dan tombstone-levensduur.** Zo'n back-up mag niet worden teruggezet.
- **Forceren van replicatie.** Het forceren van replicatie met een verouderde DC verspreidt de lingering objects.

## Controle achteraf

1. `repadmin /replsummary` toont geen fouten.
2. Het eventlog Directory Service heeft geen 1388/1988 meer.
3. Controleer de leeftijd van back-ups ten opzichte van de levensduur.

## Waarschuwingen

> [!GEVAAR] Zet nooit een DC of back-up terug die ouder is dan de tombstone-levensduur zonder plan. Verwijder zo'n DC liever uit het domein en bouw hem opnieuw op.

> [!VERIFIEER] Controleer de standaardwaarde (180 of 60 dagen) voor jouw forest; oudere forests kunnen 60 dagen hebben.

---
id: ad-dc-migratie-2016-naar-2022
title: Domeincontrollers migreren van Windows Server 2016 naar 2022: stappen
category: windows-server
subcategory: Migratie
description: Stapsgewijze migratie van een AD-omgeving met 2016-DC's naar 2022-DC's: nieuwe DC's toevoegen, rollen verplaatsen, oude DC's demoten en niveaus verhogen.
kind: procedure
platform: Windows Server 2016 en 2022
version: Windows Server 2016 naar 2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, DNS, DHCP]
tags: [dc migratie, domeincontroller vervangen, 2016 naar 2022, in-place upgrade, swing migration, fsmo overdragen, functional level, demote, install-addsdomaincontroller, migratie ad, domain controller upgrade]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [ad-extra-domeincontroller-toevoegen, ad-fsmo-rollen-netdom-ntdsutil, ad-domeincontroller-verwijderen-demoten, ad-functional-level-verhogen, server-migratie-checklist, ad-gezondheidscheck-procedure, ad-schema-concept-adprep]
rights: Domain Admin en Enterprise Admin (voor schema); lokale beheerder
status: practice
source: Microsoft Learn - Upgrade domain controllers | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/deploy/upgrade-domain-controllers | official | niet live gecontroleerd
---
## Doel

De aanbevolen methode om DC's te vervangen is niet een in-place upgrade maar het toevoegen van nieuwe 2022-DC's, het verplaatsen van rollen en het verwijderen van de oude DC's. Dit artikel geeft de volgorde als overzicht; de uitwerkingen staan in de gerelateerde artikelen.

## Wanneer gebruik je dit?

- Windows Server 2016 DC's naderen einde levensduur.
- Je wilt een schone, nieuwe installatie in plaats van een in-place upgrade.

## Procedure

1. **Gezondheid.** Voer de AD-gezondheidscheck uit; los replicatie- en DNS-fouten eerst op.
2. **Back-up.** Neem een systeemstatus-back-up van minimaal twee DC's, waaronder de FSMO-houder.
3. **Voorbereiding.** Installeer een nieuwe Windows Server 2022, geef hem een vast IP-adres, de juiste DNS-instellingen en de AD-DS-rol.
4. **Promoveren.** Voeg de server toe als extra DC (het schema wordt zo nodig opgewaardeerd; zie het schema-artikel).
5. **Controle.** Wacht tot replicatie klaar is en voer `dcdiag` uit.
6. **FSMO-rollen.** Draag alle vijf rollen over aan de nieuwe DC.
7. **Clients en services.** Zet de nieuwe DC als DNS-server in DHCP-opties en op servers met een vast IP; controleer DHCP, DNS-forwarders, NPS en andere diensten die naar het oude IP verwijzen.
8. **Demoten.** Verlaag de oude DC's netjes en verwijder ze uit de omgeving.
9. **Functional level.** Verhoog pas daarna het domein- en forestniveau, als alle DC's de vereiste versie hebben.

Commando's, alleen lezen:

```powershell safe
Get-ADDomainController -Filter * | Select-Object Name, OperatingSystem, Site, IsGlobalCatalog
```

```cmd safe
netdom query fsmo
```

Rollen overdragen (wijzigt de rolhouder):

```powershell change admin
Move-ADDirectoryServerOperationMasterRole -Identity 'DC2022-01' -OperationMasterRole SchemaMaster, DomainNamingMaster, PDCEmulator, RIDMaster, InfrastructureMaster
```

## Voorbeeld

Contoso vervangt DC01 en DC02 (2016) door DC11 en DC12 (2022) in dezelfde site. Na promotie, overdracht en demoten staat `netdom query fsmo` op DC11, en `Get-ADDomainController` toont alleen nog 2022-servers.

```text output
Name  OperatingSystem                 Site      IsGlobalCatalog
----  ---------------                 ----      ---------------
DC11  Windows Server 2022 Standard    Amsterdam            True
DC12  Windows Server 2022 Standard    Amsterdam            True
```

## Veelvoorkomende fouten

- **Oude DC-IP-adressen blijven in DNS-instellingen staan.** Clients en servers vinden dan geen DNS meer na het uitzetten van de oude DC.
- **Rollen niet overgedragen voor het demoten.** Zie het FSMO-artikel.
- **Functional level te vroeg verhoogd.** Dit sluit oudere DC's uit.
- **Certificaat voor LDAPS niet vernieuwd** op de nieuwe DC.

## Controle achteraf

1. `dcdiag` en `repadmin /replsummary` zonder fouten.
2. Inloggen, groepsbeleid en DNS werken vanaf een testclient.
3. Oude DC's zijn uit AD, DNS en Sites and Services verwijderd.

## Waarschuwingen

> [!WAARSCHUWING] Plan een terugvalpunt: bewaar de oude DC's een tijd uitgeschakeld maar niet gedemote, tot alles bewezen werkt. Een uitgeschakelde DC die te lang weg is, wordt een lingering-objectrisico.

> [!INFO] Raadpleeg ook de documentatie van applicaties die rechtstreeks met een DC-naam verbinden.

---
id: sysvol-dfsr-migratie-dfsrmig
title: SYSVOL-replicatie migreren van FRS naar DFSR met dfsrmig
category: windows-server
subcategory: Active Directory
description: De migratiestatus van SYSVOL uitlezen en de staten Prepared, Redirected en Eliminated begrijpen met dfsrmig.
kind: procedure
platform: Windows Server 2016/2019/2022
version: FRS is verouderd; Windows Server 2016 en nieuwer gebruiken DFSR voor SYSVOL
difficulty: gevorderd
tech: [Active Directory, DFSR, CMD, PowerShell]
tags: [dfsrmig, sysvol, frs, file replication service, dfsr, prepared, redirected, eliminated, sysvol migratie, getglobalstate, setglobalstate, sysvol replicatie]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-dfsr-backlog-onderzoek, dfs-namespaces-en-replicatie, ad-gezondheidscheck-procedure, ad-functional-level-verhogen, ad-replicatie-repadmin-dcdiag]
rights: Domain Admin
status: official
source: Microsoft Learn - dfsrmig | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dfsrmig | official | niet live gecontroleerd
---
## Doel

SYSVOL bevat groepsbeleid en scripts en wordt tussen DC's gerepliceerd. Oude domeinen gebruiken daarvoor FRS; nieuwere DFSR. Met `dfsrmig` migreer je in stappen en lees je de huidige status uit.

## Wanneer gebruik je dit?

- Het domein is ooit op Windows Server 2003 begonnen en SYSVOL staat nog op FRS.
- Je wilt controleren of er nog een FRS-migratie openstaat voor je DC's met 2016 of nieuwer toevoegt.
- Je zoekt de oorzaak van SYSVOL-verschillen tussen DC's.

## Commando's

Status lezen (alleen lezen):

```cmd safe
dfsrmig /getglobalstate
```

```cmd safe
dfsrmig /getmigrationstate
```

Globale status zetten. Doe dit op een DC en wacht telkens tot alle DC's de status hebben bereikt.

```cmd change admin
dfsrmig /setglobalstate 1
```

Daarna 2 en 3 in dezelfde volgorde:

```cmd change admin
dfsrmig /setglobalstate 2
```

```cmd change admin
dfsrmig /setglobalstate 3
```

## Parameters

| Staat | Naam | Betekenis |
| --- | --- | --- |
| 0 | Start | FRS repliceert SYSVOL |
| 1 | Prepared | DFSR maakt een kopie, FRS blijft actief |
| 2 | Redirected | De SYSVOL-share wijst naar de DFSR-kopie |
| 3 | Eliminated | FRS-SYSVOL is verwijderd; migratie klaar |

## Voorbeeld

Voorbeeld van de uitvoer als de migratie klaar is (tekst kan per taal verschillen):

```text output
Current DFSR global state: 'Eliminated'
Migration has reached a consistent state on all domain controllers.
Succeeded.
```

## Veelvoorkomende fouten

- **Niet alle DC's bereiken de status.** Controleer replicatie, DNS en tijd; meet met `dfsrmig /getmigrationstate`.
- **Te snel doorgaan.** Wacht op bevestiging van alle DC's voordat je de volgende staat zet.
- **Vooraf functional level te laag.** Voor DFSR-migratie is minimaal het domeinniveau Windows Server 2008 nodig.

## Controle achteraf

1. `dfsrmig /getmigrationstate` meldt een consistente toestand.
2. Controleer dat `\\contoso.local\SYSVOL` en `NETLOGON` toegankelijk zijn.
3. Een GPO-wijziging verschijnt op een tweede DC.

## Waarschuwingen

> [!WAARSCHUWING] Eliminated (staat 3) is moeilijk terug te draaien. Maak vooraf een back-up en test in een lab.

> [!INFO] In nieuwe domeinen (Windows Server 2016 en later) is DFSR al standaard; dit artikel is vooral voor oude domeinen.

---
id: ad-systemstate-backup-authoritative-restore
title: AD back-up en herstel: systeemstatus, non-authoritative en authoritative restore
category: windows-server
subcategory: Active Directory
description: Een systeemstatus-back-up van een domeincontroller maken en het verschil tussen een non-authoritative en authoritative restore begrijpen.
kind: procedure
platform: Windows Server 2016/2019/2022
version: Windows Server Backup-functie vereist
difficulty: gevorderd
tech: [Active Directory, wbadmin, ntdsutil]
tags: [systeemstatus, system state, wbadmin, systemstatebackup, systemstaterecovery, dsrm, authoritative restore, non-authoritative restore, ntdsutil, restore subtree, ad back-up, herstel, dc restore, versie]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [windows-server-backup-wbadmin, ad-recycle-bin-objecten-herstellen, ad-tombstone-lingering-objects, ad-dsrm-wachtwoord-herstelmodus, ad-domeincontroller-verwijderen-demoten]
rights: Lid van Backup Operators of Domain Admins; herstel in DSRM met het DSRM-wachtwoord
status: official
source: Microsoft Learn - wbadmin start systemstatebackup | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wbadmin-start-systemstatebackup | official | niet live gecontroleerd
source: Microsoft Learn - ntdsutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ntdsutil | official | niet live gecontroleerd
---
## Doel

Een systeemstatus-back-up van een DC bevat de AD-database, SYSVOL en de registerinformatie. Hiermee herstel je een DC (non-authoritative) of zet je specifieke verwijderde objecten terug die anders weer verdwijnen door replicatie (authoritative).

## Wanneer gebruik je dit?

- De enige DC is defect en moet worden hersteld.
- Een hele OU is per ongeluk verwijderd en de AD-prullenbak is niet beschikbaar.
- Je wilt een periodieke back-up van AD.

## Commando's

Functie installeren:

```powershell change admin
Install-WindowsFeature -Name Windows-Server-Backup
```

Systeemstatus-back-up naar een ander volume:

```cmd change admin
wbadmin start systemstatebackup -backuptarget:E: -quiet
```

Beschikbare back-ups tonen:

```cmd safe admin
wbadmin get versions
```

Herstel (in DSRM, zie het DSRM-artikel). Dit zet de DC terug naar de gekozen versie:

```cmd danger admin
wbadmin start systemstaterecovery -version:12/01/2026-02:00 -quiet
```

Voor een authoritative restore start je na het herstel, nog voor de herstart, ntdsutil. Concept (de exacte stappen controleer je in de documentatie):

```text
ntdsutil
activate instance ntds
authoritative restore
restore subtree "OU=Verkoop,DC=contoso,DC=local"
quit
quit
```

## Parameters

| Begrip | Betekenis |
| --- | --- |
| Non-authoritative restore | De DC wordt teruggezet en haalt daarna de nieuwste wijzigingen via replicatie op |
| Authoritative restore | Gemarkeerde objecten krijgen een hoger versienummer en overschrijven andere DC's |
| `-backuptarget` | Doelvolume voor de back-up |
| `-version` | Tijdstempel zoals `wbadmin get versions` die toont |

## Voorbeeld

Een beheerder verwijdert per ongeluk de OU Verkoop. Na DSRM en een systeemstatus-herstel gebruikt hij `restore subtree` zodat de OU na herstart over de domeinen heen wordt hersteld. Groepsleden kunnen apart hersteld moeten worden.

## Veelvoorkomende fouten

- **Back-up ouder dan de tombstone-levensduur.** Niet bruikbaar; zie het tombstone-artikel.
- **Geen DSRM-wachtwoord bekend.** Zonder dat kun je niet in herstelmodus.
- **Back-uptarget is het bronvolume.** Gebruik een apart volume.
- **Authoritative restore van te veel objecten.** Dat kan nieuwere wijzigingen overschrijven.

## Controle achteraf

1. `repadmin /replsummary` en `dcdiag` zonder fouten.
2. Het herstelde object bestaat op alle DC's.
3. Controleer back-uprapporten maandelijks.

## Waarschuwingen

> [!GEVAAR] Een systeemstatus-herstel op een DC met meerdere DC's in het domein is ingrijpend. Test het proces in een lab en volg een herstelplan.

> [!VERIFIEER] De ntdsutil-opdrachten en de datumnotatie van `-version` hangen af van versie en taal; controleer met de actuele documentatie.

---
id: dcdiag-tests-uitgelegd
title: dcdiag: afzonderlijke tests uitgelegd en gericht uitvoeren
category: windows-server
subcategory: Active Directory
description: Wat de belangrijkste dcdiag-tests controleren en hoe je er een gericht uitvoert in plaats van alles te draaien.
kind: reference
platform: Windows Server 2016/2019/2022
version: dcdiag is onderdeel van de AD DS-hulpprogramma's
difficulty: gevorderd
tech: [Active Directory, CMD]
tags: [dcdiag, dcdiag tests, advertising, connectivity, netlogons, services, sysvolcheck, machineaccount, knowsofroleholders, ridmanager, replications, frsevent, dfsrevent, systemlog, verifyreferences, locatorcheck, dc diagnose]
wp: [B1-K2-W1, B1-K2-W2]
related: [ad-replicatie-repadmin-dcdiag, ad-gezondheidscheck-procedure, sysvol-dfsr-migratie-dfsrmig, dns-srv-records-dc-locator, ad-fsmo-rollen-netdom-ntdsutil]
rights: Lokale beheerder op de DC; sommige tests lezen ook het domein
status: official
source: Microsoft Learn - dcdiag | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dcdiag | official | niet live gecontroleerd
---
## Doel

`dcdiag` voert een reeks diagnostische tests uit op een domeincontroller. Het bestaande artikel over replicatie gebruikt het in context; hier staat per test wat het controleert, zodat je gericht kunt testen.

## Wanneer gebruik je dit?

- Een volledige `dcdiag` geeft veel uitvoer en je wilt een specifiek onderdeel nalopen.
- Je documenteert een DC-gezondheidscontrole.

## Commando's

Basisrun op de lokale DC (alleen lezen):

```cmd safe
dcdiag
```

Uitgebreid, met kopregels per test:

```cmd safe
dcdiag /v
```

Alleen een specifieke test:

```cmd safe
dcdiag /test:services
```

Een andere DC testen en alleen fouten tonen:

```cmd safe
dcdiag /s:dc02.contoso.local /q
```

DNS-specifieke tests:

```cmd safe
dcdiag /test:dns /v
```

## Parameters

| Test | Controleert |
| --- | --- |
| Connectivity | DNS-registratie en bereikbaarheid van de DC |
| Advertising | Of de DC zichzelf correct als DC aanbiedt |
| Services | Of benodigde services draaien (bijv. NTDS, Netlogon, KDC) |
| NetLogons | Aanmeldrechten van gebruikers |
| MachineAccount | Of het computeraccount van de DC klopt |
| KnowsOfRoleHolders | Of de DC weet waar de FSMO-rollen staan |
| RidManager | Of RID-pools beschikbaar zijn |
| Replications | Of replicatie binnen de tijd slaagt |
| SysVolCheck | Of SYSVOL gereed is |
| SystemLog en FrsEvent/DFSREvent | Fouten in de logboeken |
| VerifyReferences | Of de referenties naar de DC compleet zijn |

## Voorbeeld

Na het demoten van DC01 start een beheerder `dcdiag /test:knowsofroleholders` op DC11 om te bevestigen dat alle vijf de rollen bekend zijn.

```text output
Starting test: KnowsOfRoleHolders
   ......................... DC11 passed test KnowsOfRoleHolders
```

## Veelvoorkomende fouten

- **Test mislukt door DNS.** Veel fouten komen voort uit onjuiste DNS-registraties; controleer eerst DNS.
- **Eenmalige melding.** Een melding in het eventlog kan oud zijn; bepaal of de fout nog voorkomt.
- **Rechten.** Een niet-verhoogde prompt kan resulteren in toegangsfouten.

## Controle achteraf

1. Herhaal de test na de reparatie.
2. Bewaar de uitvoer voor je documentatie: `dcdiag /v > dcdiag.txt`.

## Waarschuwingen

> [!INFO] Gebruik `dcdiag /fix` alleen als je weet wat het wijzigt; de standaardrun leest alleen.

> [!VERIFIEER] Beschikbare tests en parameters verschillen per versie; controleer met `dcdiag /?`.

---
id: dns-zonetypen-ad-integrated-stub-secondary
title: Windows DNS-zonetypen: primary, secondary, stub en AD-integrated
category: windows-server
subcategory: DNS
description: De zonetypen van Windows DNS vergelijken, replicatiescope van AD-integrated zones begrijpen en een secundaire of stubzone aanmaken.
kind: reference
platform: Windows Server 2016/2019/2022
version: DnsServer-module
difficulty: gemiddeld
tech: [DNS, PowerShell, Active Directory]
tags: [dns zone, primary zone, secondary zone, stub zone, ad-integrated, active directory integrated, replicatiescope, replication scope, Add-DnsServerSecondaryZone, Add-DnsServerStubZone, Set-DnsServerPrimaryZone, zone type, dynamische updates]
wp: [B1-K2-W1, P2-K1-W1]
related: [dns-server-zones-records, dns-forwarders-conditional-reverse-lookup, windows-dns-zone-transfer-diagnose, dns-aging-scavenging-beheer, dns-split-brain-intern-extern]
rights: DNS Admins of Domain Admin
status: official
source: Microsoft Learn - DnsServer module | https://learn.microsoft.com/en-us/powershell/module/dnsserver/ | official | niet live gecontroleerd
---
## Doel

Een DNS-zone kan op verschillende manieren worden bewaard en gerepliceerd. De keuze bepaalt hoe wijzigingen verspreid worden en wie ze mag uitvoeren. Dit overzicht helpt je het juiste type te kiezen.

## Wanneer gebruik je dit?

- Je richt een nieuwe zone in en twijfelt tussen primary en AD-integrated.
- Je wilt een zone van een externe partner lokaal beschikbaar maken (secondary of stub).
- Je wilt de replicatiescope van een AD-integrated zone wijzigen.

## Overzicht

| Type | Kenmerk |
| --- | --- |
| Primary (bestand) | Beschrijfbare kopie in een zonebestand op een server |
| AD-integrated primary | Zonegegevens in AD; elke DC met DNS kan schrijven; beveiligde dynamische updates mogelijk |
| Secondary | Alleen-lezen kopie via zone transfer van een primaire server |
| Stub | Bevat alleen NS-, SOA- en glue-records van de zone |

Replicatiescope van AD-integrated zones: alle DNS-servers in het forest, alle DNS-servers in het domein, alle domeincontrollers in het domein (legacy) of een applicatiepartitie.

## Commando's

Overzicht van zones en hun type:

```powershell safe
Get-DnsServerZone | Select-Object ZoneName, ZoneType, IsDsIntegrated, ReplicationScope, DynamicUpdate
```

Secundaire zone toevoegen:

```powershell change
Add-DnsServerSecondaryZone -Name 'partner.example' -ZoneFile 'partner.example.dns' -MasterServers 192.168.50.10
```

Stubzone toevoegen:

```powershell change
Add-DnsServerStubZone -Name 'partner.example' -MasterServers 192.168.50.10 -ZoneFile 'partner.example.stub.dns'
```

Replicatiescope van een AD-integrated zone wijzigen:

```powershell change
Set-DnsServerPrimaryZone -Name 'contoso.local' -ReplicationScope Forest
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-MasterServers` | Servers waarvan de zone wordt overgenomen |
| `-ZoneFile` | Naam van het zonebestand |
| `-ReplicationScope` | `Domain`, `Forest`, `Legacy` of `Custom` |
| `-DynamicUpdate` | `None`, `NonsecureAndSecure` of `Secure` |

## Voorbeeld

`contoso.local` is AD-integrated met scope Domain. De partnerzone `partner.example` is een secondary op beide DC's, zodat intern opzoeken niet over het WAN hoeft.

```text output
ZoneName         ZoneType IsDsIntegrated ReplicationScope DynamicUpdate
--------         -------- -------------- ---------------- -------------
contoso.local    Primary  True           Domain           Secure
partner.example  Secondary False                          None
```

## Veelvoorkomende fouten

- **Zone transfer geweigerd.** De primaire server staat de secundaire niet toe; stel de overdracht daar in.
- **Secundaire zone is verouderd.** Controleer de SOA-serial en de refreshinterval.
- **Stubzone zonder bereikbare masters.** De NS-records worden dan niet ververst.
- **Beveiligde updates niet mogelijk.** Dat vereist een AD-integrated zone.

## Controle achteraf

1. `Get-DnsServerZone` toont het verwachte type.
2. `Resolve-DnsName` voor een record uit de zone slaagt.
3. Wijzig op de primaire kant en controleer de overname.

## Waarschuwingen

> [!WAARSCHUWING] Het wijzigen van de replicatiescope verandert waar de zone wordt opgeslagen. Voer het uit buiten piekuren en controleer daarna alle DNS-servers.

---
id: dns-server-logging-diagnostics
title: Windows DNS-server: diagnostische logging en debuglog
category: windows-server
subcategory: DNS
description: Diagnostische logging van de Windows DNS-server in- en uitschakelen, het logboek lezen en de impact begrijpen.
kind: procedure
platform: Windows Server 2016/2019/2022
version: DnsServer-module
difficulty: gevorderd
tech: [DNS, PowerShell, Event Viewer]
tags: [dns logging, dns debug log, Set-DnsServerDiagnostics, Get-DnsServerDiagnostics, dns diagnostics, analytic log, dns.log, queries loggen, dns troubleshooting, Microsoft-Windows-DNSServer]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-dynamic-update-diagnose, dns-server-zones-records, dnscmd-versus-powershell, ad-gezondheidscheck-procedure]
rights: Lokale beheerder of DNS Admins
status: official
source: Microsoft Learn - DNS logging and diagnostics | https://learn.microsoft.com/en-us/windows-server/networking/dns/dns-logging-and-diagnostics | official | niet live gecontroleerd
---
## Doel

Wanneer DNS-fouten niet duidelijk zijn, kun je op de server diagnostische logging aanzetten om verzoeken, antwoorden en updates te zien. Dit is zwaarder dan standaardlogging en bedoeld voor een beperkte periode.

## Wanneer gebruik je dit?

- Clients krijgen onverklaarbare resolutiefouten.
- Je wilt zien welke clients een bepaalde naam opvragen.
- Dynamische updates mislukken en je wilt de updateverzoeken zien.

## Commando's

Huidige instellingen lezen:

```powershell safe
Get-DnsServerDiagnostics
```

Alle diagnostische opties inschakelen (zwaar; tijdelijk gebruiken):

```powershell change admin
Set-DnsServerDiagnostics -All $true
```

Gericht inschakelen: queries en antwoorden naar bestand:

```powershell change admin
Set-DnsServerDiagnostics -Queries $true -Answers $true -EnableLoggingToFile $true -LogFilePath 'C:\Temp\dns.log' -MaxMBFileSize 500000000
```

Weer uitzetten:

```powershell change admin
Set-DnsServerDiagnostics -All $false
```

Het DNS-Server-eventlog lezen:

```powershell safe
Get-WinEvent -LogName 'DNS Server' -MaxEvents 20 | Select-Object TimeCreated, Id, LevelDisplayName, Message
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-All` | Alle diagnostische opties tegelijk |
| `-Queries` | Log binnenkomende queries |
| `-Answers` | Log antwoorden |
| `-EnableLoggingToFile` | Schrijf naar een bestand |
| `-LogFilePath` | Pad van het logbestand |
| `-MaxMBFileSize` | Maximale bestandsgrootte (waarde in bytes) |

## Voorbeeld

Een team meldt dat `app01.contoso.local` soms niet resolveert. Je zet logging 30 minuten aan, zoekt in het bestand op `app01` en ziet dat een verouderde forwarder time-outs geeft.

## Veelvoorkomende fouten

- **Schijf loopt vol.** Het logbestand kan snel groeien; beperk de grootte en tijd.
- **Prestaties dalen.** Alle opties aan belast de server.
- **Pad niet beschrijfbaar.** De DNS-service moet naar de map kunnen schrijven.
- **Vergeten uit te zetten.** Zet logging uit na de analyse.

## Controle achteraf

1. `Get-DnsServerDiagnostics` toont de opties weer op `False`.
2. Archiveer of verwijder het logbestand volgens beleid; het bevat clientgegevens.

## Waarschuwingen

> [!WAARSCHUWING] Querylogs bevatten gegevens over gebruikersgedrag. Behandel ze als persoonsgegevens en bewaar ze niet langer dan nodig.

> [!VERIFIEER] Controleer parameternamen en eenheden (zoals `-MaxMBFileSize`) met `Get-Help Set-DnsServerDiagnostics -Full` op jouw server.

---
id: dnscmd-versus-powershell
title: dnscmd versus PowerShell: DNS-beheer vertalen
category: windows-server
subcategory: DNS
description: Vergelijking tussen het oude dnscmd en de DnsServer-cmdlets voor veelgebruikte DNS-beheeropdrachten.
kind: reference
platform: Windows Server 2016/2019/2022
version: dnscmd blijft aanwezig
difficulty: gemiddeld
tech: [DNS, CMD, PowerShell]
tags: [dnscmd, dnsserver module, Get-DnsServerZone, Clear-DnsServerCache, Get-DnsServerResourceRecord, enumzones, zoneprint, clearcache, dns beheer, vertalen, legacy]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-server-zones-records, dns-zonetypen-ad-integrated-stub-secondary, dns-server-logging-diagnostics, dsquery-dsget-versus-powershell]
rights: DNS Admins of lokale beheerder
status: official
source: Microsoft Learn - dnscmd | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dnscmd | official | niet live gecontroleerd
---
## Doel

`dnscmd` is het oudere commandoregelprogramma voor DNS-beheer. Nieuwere scripts gebruiken de DnsServer-module. Deze referentie helpt bij het herkennen en vertalen.

## Wanneer gebruik je dit?

- Je neemt oude scripts of handleidingen met `dnscmd` over.
- Je moet snel iets op een server controleren zonder PowerShell-module.

## Vertaaltabel

| Doel | dnscmd | PowerShell |
| --- | --- | --- |
| Zones tonen | `dnscmd /enumzones` | `Get-DnsServerZone` |
| Records tonen | `dnscmd /zoneprint contoso.local` | `Get-DnsServerResourceRecord -ZoneName contoso.local` |
| Servercache legen | `dnscmd /clearcache` | `Clear-DnsServerCache` |
| Serverinformatie | `dnscmd /info` | `Get-DnsServer` |
| Record toevoegen | `dnscmd /recordadd contoso.local app01 A 10.0.1.20` | `Add-DnsServerResourceRecordA -ZoneName contoso.local -Name app01 -IPv4Address 10.0.1.20` |

## Commando's

Alleen lezen:

```cmd safe
dnscmd /enumzones
```

```powershell safe
Get-DnsServerZone | Select-Object ZoneName, ZoneType, IsDsIntegrated
```

Cache van de DNS-server legen (de servercache, niet de clientcache):

```powershell change admin
Clear-DnsServerCache -Force
```

Record toevoegen:

```powershell change
Add-DnsServerResourceRecordA -ZoneName 'contoso.local' -Name 'app01' -IPv4Address '10.0.1.20' -TimeToLive 01:00:00
```

Record verwijderen:

```powershell danger
Remove-DnsServerResourceRecord -ZoneName 'contoso.local' -RRType A -Name 'app01' -RecordData '10.0.1.20' -Force
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-ZoneName` | Zone waarin gewerkt wordt |
| `-Name` | Relatieve recordnaam |
| `-IPv4Address` | Doeladres voor een A-record |
| `-TimeToLive` | TTL in uu:mm:ss |
| `-Force` | Onderdrukt de bevestigingsvraag |

## Voorbeeld

Een oud script ruimt met `dnscmd /clearcache` de cache op. Je vervangt het door `Clear-DnsServerCache -Force` en voegt logging toe.

```text output
ZoneName      ZoneType IsDsIntegrated
--------      -------- --------------
contoso.local Primary  True
_msdcs.contoso.local Primary True
```

## Veelvoorkomende fouten

- **Verwisseling met de clientcache.** De clientcache leeg je met `ipconfig /flushdns`; zie het bijbehorende artikel.
- **Recordnaam met punt.** Een volledige naam of een relatieve naam geeft verschillende resultaten.
- **Verwijderen zonder `-RecordData`.** Bij meerdere records met dezelfde naam moet je opgeven welk record weg moet.

## Controle achteraf

1. `Get-DnsServerResourceRecord -ZoneName contoso.local -Name app01` toont het resultaat.
2. `Resolve-DnsName app01.contoso.local` geeft het verwachte adres.

## Waarschuwingen

> [!WAARSCHUWING] Het verwijderen van records kan diensten onderbreken. Exporteer eerst de zone of noteer de records.

> [!VERIFIEER] Controleer de exacte dnscmd-syntaxis met `dnscmd /?` voordat je hem in scripts gebruikt.

---
id: dns-policy-concept-windows
title: DNS-policy in Windows Server: concept en toepassingen
category: windows-server
subcategory: DNS
description: Wat DNS-policy is en welke scenario's het mogelijk maakt, zoals antwoorden op basis van clientlocatie of tijd, met een voorbeeldconfiguratie.
kind: concept
platform: Windows Server 2016/2019/2022
version: DNS-policy bestaat sinds Windows Server 2016
difficulty: gevorderd
tech: [DNS, PowerShell]
tags: [dns policy, query resolution policy, client subnet, Add-DnsServerQueryResolutionPolicy, Add-DnsServerClientSubnet, geo-location, tijd, load balancing, filtering, split-brain, zonescope]
wp: [B1-K2-W1, P2-K1-W1]
related: [dns-split-brain-intern-extern, dns-zonetypen-ad-integrated-stub-secondary, dns-forwarders-conditional-reverse-lookup, dns-server-zones-records]
rights: DNS Admins of Domain Admin
status: unverified
source: Microsoft Learn - DNS policies overview | https://learn.microsoft.com/en-us/windows-server/networking/dns/deploy/dns-policies-overview | unverified | niet live gecontroleerd
---
## Doel

Met DNS-policy bepaalt de Windows DNS-server op basis van criteria (clientsubnet, tijdstip, queryeigenschappen) welk antwoord een client krijgt, of dat de query wordt geblokkeerd of doorgestuurd.

## Wanneer gebruik je dit?

- Interne en externe clients moeten voor dezelfde naam een ander adres krijgen (split-brain).
- Verkeer moet over meerdere servers worden verdeeld.
- Je wilt queries naar bepaalde domeinen blokkeren.

## Onderdelen

| Onderdeel | Rol |
| --- | --- |
| Client subnet | Benoemde lijst IP-bereiken waarop een policy kan filteren |
| Zonescope | Een alternatieve set records binnen dezelfde zone |
| Query resolution policy | Koppelt criteria aan een actie (toestaan, weigeren, andere zonescope) |

## Commando's

Bestaande policies bekijken:

```powershell safe
Get-DnsServerQueryResolutionPolicy
```

Voorbeeld: een clientsubnet en een zonescope aanmaken en gebruiken. Dit zijn de cmdlets zoals ze in de documentatie staan; controleer parameters op jouw server.

```powershell change admin
Add-DnsServerClientSubnet -Name 'Intern' -IPv4Subnet '10.0.0.0/8'
Add-DnsServerZoneScope -ZoneName 'contoso.example' -Name 'InternScope'
Add-DnsServerResourceRecord -ZoneName 'contoso.example' -A -Name 'www' -IPv4Address '10.0.1.80' -ZoneScope 'InternScope'
Add-DnsServerQueryResolutionPolicy -Name 'InternBeleid' -Action ALLOW -ClientSubnet 'EQ,Intern' -ZoneScope 'InternScope,1' -ZoneName 'contoso.example'
```

## Voorbeeld

Voor `www.contoso.example` geven interne clients (10.0.0.0/8) het interne adres terug, externe clients het publieke adres uit de standaardscope.

```text output
Name        : InternBeleid
Action      : ALLOW
ProcessingOrder : 1
```

## Veelvoorkomende fouten

- **Verkeerde clientsubnet-notatie.** Controleer de CIDR-notatie.
- **Policy zonder fallback.** Clients buiten de criteria vallen terug op de standaardscope; test dat.
- **Policy op de verkeerde server.** Policies zijn per DNS-server; herhaal ze op alle servers.

## Controle achteraf

1. Test met `Resolve-DnsName` vanaf een client in en buiten het subnet.
2. Controleer `Get-DnsServerQueryResolutionPolicy` op elke server.

## Waarschuwingen

> [!VERIFIEER] Parameters van `Add-DnsServerQueryResolutionPolicy` (met name de notatie van `-ClientSubnet` en `-ZoneScope`) zijn hier uit het hoofd opgenomen en niet live gecontroleerd. Test in een lab.

> [!LET OP] Policies zijn niet automatisch gerepliceerd tussen DNS-servers.

---
id: dns-split-brain-intern-extern
title: Split-brain DNS: interne en externe zones voor dezelfde naam
category: windows-server
subcategory: DNS
description: Wat split-brain DNS is, welke ontwerpkeuzes er zijn (aparte zones, subdomein, DNS-policy) en hoe je het test.
kind: concept
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [DNS, PowerShell]
tags: [split-brain dns, split horizon, split dns, interne zone, externe zone, dezelfde domeinnaam, publiek domein, intern domein, nslookup, Resolve-DnsName]
wp: [B1-K2-W1, P2-K1-W1]
related: [dns-policy-concept-windows, dns-zonetypen-ad-integrated-stub-secondary, dns-forwarders-conditional-reverse-lookup, dns-delegatie-glue-diagnose]
rights: DNS Admins of Domain Admin
status: practice
source: Microsoft Learn - DNS overview | https://learn.microsoft.com/en-us/windows-server/networking/dns/dns-top | official | niet live gecontroleerd
---
## Doel

Bij split-brain (split-horizon) DNS geeft dezelfde domeinnaam een ander antwoord voor interne en externe gebruikers. Dit gebeurt als het bedrijf een publiek domein (bijvoorbeeld `contoso.nl`) ook intern gebruikt.

## Wanneer gebruik je dit?

- Interne gebruikers moeten `portal.contoso.nl` direct op het interne IP bereiken, externe gebruikers via de firewall.
- Het interne AD-domein heet hetzelfde als het publieke domein.

## Ontwerpopties

| Optie | Beschrijving | Opmerking |
| --- | --- | --- |
| Aparte interne zone | Interne DNS-servers hosten een eigen zone `contoso.nl` | Je moet alle publieke records die intern nodig zijn ook intern zetten |
| Subdomein voor AD | AD gebruikt `ad.contoso.nl`, publiek domein blijft apart | Aanbevolen voor nieuwe omgevingen |
| DNS-policy | Een zone, antwoorden afhankelijk van clientsubnet | Zie het artikel over DNS-policy |

## Commando's

Intern en extern vergelijken (alleen lezen):

```powershell safe
Resolve-DnsName -Name portal.contoso.nl -Type A -Server dc01.contoso.local
Resolve-DnsName -Name portal.contoso.nl -Type A -Server 1.1.1.1
```

Controleren welke zones een server host:

```powershell safe
Get-DnsServerZone | Where-Object ZoneName -like '*contoso.nl'
```

Een interne zone met een enkel record maken:

```powershell change
Add-DnsServerPrimaryZone -Name 'contoso.nl' -ReplicationScope Domain
Add-DnsServerResourceRecordA -ZoneName 'contoso.nl' -Name 'portal' -IPv4Address '10.0.1.80'
```

## Voorbeeld

Intern geeft `portal.contoso.nl` 10.0.1.80, extern het publieke adres van de firewall. Alle andere publieke records (zoals `www` en `mail`) moeten ook in de interne zone staan, anders resolveren ze intern niet meer.

```text output
Name                     Type TTL Section IPAddress
----                     ---- --- ------- ---------
portal.contoso.nl        A    3600 Answer 10.0.1.80
```

## Veelvoorkomende fouten

- **Interne zone mist publieke records.** Intern bereikbare diensten verdwijnen; vul de interne zone aan.
- **Verouderde records.** Bij een publieke wijziging moet de interne zone handmatig mee.
- **Clients gebruiken extern DNS.** Dan zien ze het externe antwoord; controleer de DNS-instellingen en VPN.

## Controle achteraf

1. `Resolve-DnsName` intern en extern geeft verschillende, verwachte antwoorden.
2. Documenteer welke records bewust verschillen.

## Waarschuwingen

> [!LET OP] Split-brain vergroot beheerlast. Een apart subdomein voor het interne domein vermijdt veel problemen.

---
id: dns-srv-records-dc-locator
title: DNS SRV-records en de DC-locator: hoe clients een domeincontroller vinden
category: windows-server
subcategory: DNS
description: Hoe Windows-clients via SRV-records in DNS een domeincontroller vinden, welke records de DC registreert en hoe je dat controleert.
kind: reference
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [DNS, Active Directory, CMD, PowerShell]
tags: [srv record, dc locator, _ldap._tcp, _msdcs, _kerberos, netlogon.dns, nltest, dsgetdc, nslookup, resolve-dnsname, dc vinden, dns registratie dc, nltest /dsgetdc]
wp: [B1-K2-W1, B1-K2-W2]
related: [dns-dynamic-update-diagnose, ad-sites-and-services-subnetten, dcdiag-tests-uitgelegd, ad-secure-channel-diagnose, ad-global-catalog-beheer]
rights: Lezen: domeingebruiker; Netlogon herregistreren: lokale beheerder
status: official
source: Microsoft Learn - nltest | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/nltest | official | niet live gecontroleerd
---
## Doel

Windows-clients vinden een DC via SRV-records in de DNS-zone van het domein, zoals `_ldap._tcp.dc._msdcs.contoso.local`. De Netlogon-service van elke DC registreert die records. Ontbreken ze, dan lukt inloggen of domein-join niet.

## Wanneer gebruik je dit?

- Een computer kan het domein niet vinden of de DC-locator geeft een verkeerde DC.
- Een nieuwe DC is gepromoveerd maar clients zien hem niet.
- Je controleert de site-registratie (`_sites`).

## Commando's

SRV-records opvragen (alleen lezen):

```cmd safe
nslookup -type=SRV _ldap._tcp.dc._msdcs.contoso.local
```

```powershell safe
Resolve-DnsName -Name _ldap._tcp.dc._msdcs.contoso.local -Type SRV
```

Welke DC de client gebruikt:

```cmd safe
nltest /dsgetdc:contoso.local
```

De records van een DC opnieuw laten registreren (op de DC):

```cmd change admin
nltest /dsregdns
```

De verwachte records staan ook in het bestand `%SystemRoot%\System32\Config\netlogon.dns`.

## Parameters

| Record | Doel |
| --- | --- |
| `_ldap._tcp.dc._msdcs.<domein>` | Alle DC's |
| `_kerberos._tcp.<domein>` | Kerberos-KDC's |
| `_ldap._tcp.<site>._sites.dc._msdcs.<domein>` | DC's in een specifieke site |
| `_gc._tcp.<forest>` | Global Catalog-servers |

## Voorbeeld

Na promotie van DC12 mist `_ldap._tcp.dc._msdcs.contoso.local` zijn naam. Je voert `nltest /dsregdns` op DC12 uit en vraagt de records opnieuw op.

```text output
_ldap._tcp.dc._msdcs.contoso.local SRV service location:
          priority       = 0
          weight         = 100
          port           = 389
          svr hostname   = dc12.contoso.local
```

## Veelvoorkomende fouten

- **DC gebruikt als DNS een externe server.** De DC registreert dan in de verkeerde zone; zet zijn eigen of een andere DC als DNS.
- **Zone staat dynamische updates niet toe.** Zet beveiligde updates aan.
- **Netlogon draait niet of is vastgelopen.** Herstart de service en registreer opnieuw.
- **Verkeerde site.** Controleer subnetten in Sites and Services.

## Controle achteraf

1. De SRV-records noemen alle verwachte DC's.
2. `nltest /dsgetdc:contoso.local` kiest een DC in de eigen site.

## Waarschuwingen

> [!TIP] Vergelijk `netlogon.dns` met wat de DNS-server werkelijk toont: dat laat meteen zien wat ontbreekt.

---
id: dhcp-backup-restore-export-import
title: DHCP-server back-up, herstel en migratie met Backup-DhcpServer en Export-DhcpServer
category: windows-server
subcategory: DHCP
description: De DHCP-configuratie en leases back-uppen, terugzetten en naar een andere server migreren met de DhcpServer-cmdlets.
kind: procedure
platform: Windows Server 2016/2019/2022
version: DhcpServer-module
difficulty: gemiddeld
tech: [DHCP, PowerShell]
tags: [dhcp back-up, Backup-DhcpServer, Restore-DhcpServer, Export-DhcpServer, Import-DhcpServer, dhcp migratie, leases exporteren, dhcp herstel, scopes terugzetten, dhcp database]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [dhcp-scope-beheren, dhcp-failover-reservations-scopes, server-migratie-checklist, windows-server-backup-wbadmin, dhcp-autorisatie-in-ad]
rights: Lokale beheerder of lid van DHCP Administrators
status: official
source: Microsoft Learn - DhcpServer module | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/ | official | niet live gecontroleerd
---
## Doel

Met `Backup-DhcpServer` en `Export-DhcpServer` leg je scopes, opties, reserveringen en (bij export) leases vast. Daarmee herstel je een defecte DHCP-server of migreer je naar een nieuwe.

## Wanneer gebruik je dit?

- Voor een ingrijpende wijziging of upgrade van de DHCP-server.
- Bij een migratie naar een nieuwe server met een andere naam of ander IP-adres.
- Als aanvulling op een periodieke back-up.

## Commando's

Back-up naar een map (de map moet bestaan):

```powershell change admin
New-Item -ItemType Directory -Path 'D:\Backup\DHCP' -Force | Out-Null
Backup-DhcpServer -Path 'D:\Backup\DHCP'
```

Herstellen uit die back-up:

```powershell danger admin
Restore-DhcpServer -Path 'D:\Backup\DHCP'
```

Export voor migratie, inclusief leases:

```powershell change admin
Export-DhcpServer -File 'D:\Backup\dhcp-export.xml' -Leases
```

Import op de nieuwe server. Dit overschrijft bestaande configuratie van die server.

```powershell danger admin
Import-DhcpServer -File 'D:\Backup\dhcp-export.xml' -BackupPath 'D:\Backup\DHCP-voor-import' -Leases
```

Controle op de nieuwe server:

```powershell safe
Get-DhcpServerv4Scope | Select-Object ScopeId, Name, State
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Path` | Map voor de back-up |
| `-File` | Exportbestand |
| `-Leases` | Neem ook de actieve leases mee |
| `-BackupPath` | Back-upmap van de huidige configuratie voor import |

## Voorbeeld

DHCP01 (2016) wordt vervangen door DHCP02 (2022). Je exporteert op DHCP01 met leases, importeert op DHCP02, autoriseert hem in AD, en zet daarna DHCP01 uit.

```text output
ScopeId     Name           State
-------     ----           -----
10.0.10.0   Kantoor        Active
10.0.20.0   Wifi-gasten    Active
```

## Veelvoorkomende fouten

- **Twee actieve DHCP-servers met dezelfde scope.** Zet de oude scope inactief voor je de nieuwe activeert.
- **Nieuwe server niet geautoriseerd.** Zonder autorisatie in AD deelt hij geen leases uit.
- **Back-upmap bestaat niet.** Maak hem eerst aan.
- **Restore op een andere versie.** Test eerst; gebruik liever export en import voor migratie.

## Controle achteraf

1. De scopes, opties en reserveringen komen overeen met de bron.
2. Een testclient krijgt een adres en juiste opties.
3. Controleer het DHCP-eventlog.

## Waarschuwingen

> [!WAARSCHUWING] Restore en import wijzigen de volledige configuratie. Maak altijd eerst een back-up van de huidige toestand.

---
id: dhcp-autorisatie-in-ad
title: DHCP-server autoriseren in Active Directory en rogue DHCP voorkomen
category: windows-server
subcategory: DHCP
description: Een Windows DHCP-server autoriseren in AD, de lijst van geautoriseerde servers bekijken en begrijpen hoe dit helpt tegen ongewenste DHCP-servers.
kind: procedure
platform: Windows Server 2016/2019/2022
version: DhcpServer-module
difficulty: gemiddeld
tech: [DHCP, Active Directory, PowerShell]
tags: [dhcp autorisatie, authorized dhcp server, Add-DhcpServerInDC, Get-DhcpServerInDC, rogue dhcp, ongeautoriseerde dhcp, enterprise admin, dhcp in ad, netsh dhcp show server]
wp: [B1-K2-W1, P2-K1-W1]
related: [rogue-dhcp-dhcp-snooping, dhcp-scope-beheren, dhcp-failover-reservations-scopes, dhcp-backup-restore-export-import]
rights: Enterprise Admin of een gedelegeerd recht om DHCP-servers te autoriseren
status: official
source: Microsoft Learn - Add-DhcpServerInDC | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/add-dhcpserverindc | official | niet live gecontroleerd
---
## Doel

Een Windows DHCP-server in een domein deelt pas adressen uit nadat hij is geautoriseerd in Active Directory. Dat voorkomt dat een per ongeluk geplaatste Windows-server als DHCP-server gaat werken. Het beschermt niet tegen niet-Windows-apparaten; daarvoor is DHCP snooping op de switch.

## Wanneer gebruik je dit?

- Na het installeren van de DHCP-rol op een nieuwe server.
- Een DHCP-server deelt geen adressen uit en toont een rood pijltje.
- Je wilt zien welke servers geautoriseerd zijn.

## Commando's

Geautoriseerde servers bekijken (alleen lezen):

```powershell safe
Get-DhcpServerInDC
```

Een server autoriseren:

```powershell change admin
Add-DhcpServerInDC -DnsName 'dhcp02.contoso.local' -IPAddress 10.0.1.12
```

Autorisatie intrekken:

```powershell danger admin
Remove-DhcpServerInDC -DnsName 'dhcp02.contoso.local' -IPAddress 10.0.1.12
```

Na de autorisatie kan de melding "Configuration Complete" ontbreken; voltooi dan de post-installatiestap van de DHCP-rol:

```powershell change admin
Add-DhcpServerSecurityGroup
Restart-Service dhcpserver
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-DnsName` | FQDN van de DHCP-server |
| `-IPAddress` | IP-adres van de DHCP-server |

## Voorbeeld

Bij een nieuwe server `dhcp02` staan de scopes klaar, maar clients krijgen niets. `Get-DhcpServerInDC` toont hem niet. Na `Add-DhcpServerInDC` en herstart van de service wordt hij actief.

```text output
IPAddress DnsName
--------- -------
10.0.1.11 dhcp01.contoso.local
10.0.1.12 dhcp02.contoso.local
```

## Veelvoorkomende fouten

- **Geen rechten.** Het autoriseren vereist hoge rechten (Enterprise Admin tenzij gedelegeerd).
- **Server niet lid van het domein.** Zonder domein kan hij niet geautoriseerd worden en deelt een standalone server wel uit.
- **Verkeerd IP-adres bij autorisatie.** Dit moet het adres van de server zijn.
- **Het rode pijltje verdwijnt niet.** Ververs de console en controleer AD-replicatie.

## Controle achteraf

1. De server staat in `Get-DhcpServerInDC`.
2. Een testclient krijgt een adres.
3. Controleer ook DHCP snooping op de switches.

## Waarschuwingen

> [!LET OP] Autorisatie in AD is geen vervanging voor beveiliging op netwerkniveau. Een ongeautoriseerd apparaat kan nog steeds uitdelen.

> [!VERIFIEER] Controleer of de post-installatie cmdlets van jouw serverversie gelijk zijn aan hierboven.

---
id: dhcp-dns-updates-naambescherming
title: DHCP en dynamische DNS-updates: instellingen en naambescherming
category: windows-server
subcategory: DHCP
description: Instellen hoe de Windows DHCP-server DNS-records namens clients bijwerkt, en het gebruik van DNS-credentials en naambescherming.
kind: procedure
platform: Windows Server 2016/2019/2022
version: DhcpServer-module
difficulty: gevorderd
tech: [DHCP, DNS, PowerShell]
tags: [dhcp dns update, Set-DhcpServerv4DnsSetting, Get-DhcpServerv4DnsSetting, Set-DhcpServerDnsCredential, name protection, naambescherming, dynamische updates, ptr record, A record, dhcp dns, DynamicUpdates]
wp: [B1-K2-W1, P2-K1-W1]
related: [dns-dynamic-update-diagnose, dns-aging-scavenging-beheer, dhcp-scope-beheren, dns-server-zones-records]
rights: DHCP Administrators of lokale beheerder; DNS-recht voor het gebruikte account
status: official
source: Microsoft Learn - Set-DhcpServerv4DnsSetting | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/set-dhcpserverv4dnssetting | official | niet live gecontroleerd
---
## Doel

De DHCP-server kan A- en PTR-records van clients in DNS bijwerken. Standaard werkt de client zijn eigen A-record bij en de server de PTR. Met naambescherming (name protection) voorkom je dat een client de naam van een ander overneemt.

## Wanneer gebruik je dit?

- Clients zoals printers of Linux-hosts registreren zichzelf niet in DNS.
- Er staan dubbele of verouderde records in DNS na veel leasewissels.
- Je wilt beveiligde updates met een vast serviceaccount.

## Commando's

Huidige instelling lezen op serverniveau:

```powershell safe
Get-DhcpServerv4DnsSetting
```

Alles laten bijwerken door de server, ook voor clients die dat niet kunnen:

```powershell change admin
Set-DhcpServerv4DnsSetting -DynamicUpdates Always -UpdateDnsRRForOlderClients $true -DeleteDnsRROnLeaseExpiry $true
```

Naambescherming aanzetten op een scope:

```powershell change admin
Set-DhcpServerv4DnsSetting -ScopeId 10.0.10.0 -NameProtection $true
```

Een DNS-serviceaccount voor updates instellen. De wachtwoordvraag verschijnt interactief.

```powershell change admin
Set-DhcpServerDnsCredential -Credential (Get-Credential CONTOSO\svc-dhcpdns) -ComputerName dhcp01
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-DynamicUpdates` | `Never`, `OnClientRequest` of `Always` |
| `-UpdateDnsRRForOlderClients` | Ook updaten voor clients zonder FQDN-optie |
| `-DeleteDnsRROnLeaseExpiry` | Verwijder records als de lease verloopt |
| `-NameProtection` | Voorkomt naamovername |
| `-ScopeId` | Scope waarop de instelling geldt |

## Voorbeeld

Een netwerkprinter krijgt een lease maar staat niet in DNS. Na `-DynamicUpdates Always` maakt de DHCP-server een A- en PTR-record aan.

```text output
DynamicUpdates               : OnClientRequest
DeleteDnsRROnLeaseExpiry     : True
UpdateDnsRRForOlderClients   : False
NameProtection               : False
```

## Veelvoorkomende fouten

- **Records worden niet aangemaakt.** De DNS-zone staat geen dynamische updates toe, of de DHCP-server heeft geen recht.
- **Verouderde records.** Zet scavenging aan; zie het artikel over aging en scavenging.
- **Updates onder computeraccount.** Gebruik een serviceaccount, niet een domeinbeheerder, en beperk het.
- **Naambescherming zonder updates.** Zorg dat updates werken.

## Controle achteraf

1. `Get-DhcpServerv4DnsSetting` toont de gewenste waarden.
2. `Resolve-DnsName` voor de clientnaam geeft het geleasde adres.
3. Controleer het PTR-record in de reverse-zone.

## Waarschuwingen

> [!LET OP] Gebruik nooit een domeinbeheerder als DNS-credential voor DHCP. Dat verhoogt het risico bij compromittering van de DHCP-server.

---
id: dhcp-audit-log-leases-controleren
title: DHCP-auditlog en actieve leases controleren
category: windows-server
subcategory: DHCP
description: Het DHCP-auditlog en de leaselijst gebruiken om te zien welk apparaat welk adres kreeg en om scope-uitputting te herkennen.
kind: procedure
platform: Windows Server 2016/2019/2022
version: DhcpServer-module
difficulty: gemiddeld
tech: [DHCP, PowerShell]
tags: [dhcp audit log, DhcpSrvLog, Get-DhcpServerv4Lease, Get-DhcpServerv4ScopeStatistics, Get-DhcpServerAuditLog, leases, welk apparaat, mac-adres, scope vol, dhcp onderzoek, dhcp logging]
wp: [B1-K2-W1, B1-K2-W2]
related: [dhcp-scope-beheren, dhcp-scope-uitputting-diagnose, dhcp-dora, dhcp-probleem-169-254-diagnosepad]
rights: DHCP Users (lezen) of lokale beheerder
status: official
source: Microsoft Learn - Get-DhcpServerv4Lease | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/get-dhcpserverv4lease | official | niet live gecontroleerd
---
## Doel

De DHCP-server houdt actieve leases bij en schrijft gebeurtenissen naar een auditlog. Daarmee beantwoord je wie op een bepaald tijdstip welk IP-adres had en of een scope bijna vol is.

## Wanneer gebruik je dit?

- Je moet een IP-adres terugbrengen naar een apparaat (bijvoorbeeld bij een incident).
- Een scope loopt vol en je zoekt de oorzaak.
- Je controleert of een client een lease heeft aangevraagd.

## Commando's

Actieve leases in een scope (alleen lezen):

```powershell safe
Get-DhcpServerv4Lease -ScopeId 10.0.10.0 | Select-Object IPAddress, ClientId, HostName, AddressState, LeaseExpiryTime
```

Lease zoeken op IP-adres:

```powershell safe
Get-DhcpServerv4Lease -IPAddress 10.0.10.57
```

Scopegebruik:

```powershell safe
Get-DhcpServerv4ScopeStatistics -ScopeId 10.0.10.0 | Select-Object ScopeId, Free, InUse, PercentageInUse
```

Auditloginstellingen:

```powershell safe
Get-DhcpServerAuditLog
```

Het log staat standaard in de map `C:\Windows\System32\dhcp` als bestand `DhcpSrvLog-<dag>.log`.

## Parameters

| Veld | Betekenis |
| --- | --- |
| `ClientId` | MAC-adres van de client |
| `AddressState` | Bijv. Active, Declined of ActiveReservation |
| `LeaseExpiryTime` | Einde van de lease |
| `PercentageInUse` | Bezettingsgraad van de scope |

## Voorbeeld

Een beveiligingsmelding noemt `10.0.10.57` op 1 december rond 09:30. De lease toont HostName `LAPTOP-JV` en het MAC-adres; het auditlog van die dag bevestigt het tijdstip.

```text output
IPAddress   ClientId           HostName   AddressState LeaseExpiryTime
---------   --------           --------   ------------ ---------------
10.0.10.57  aa-bb-cc-dd-ee-ff  LAPTOP-JV  Active       9-12-2026 09:12:00
```

## Veelvoorkomende fouten

- **Lease is al verlopen en hergebruikt.** Controleer het log van het juiste tijdstip.
- **Log zonder rotatie.** Het auditlog schrijft per weekdag en overschrijft; archiveer als je langer wilt bewaren.
- **Hoge bezetting door korte gastleases.** Verkort de leasetijd niet zonder analyse.

## Controle achteraf

1. De gevonden MAC-adressen komen overeen met je inventaris.
2. Documenteer de bevindingen in het ticket.

## Waarschuwingen

> [!LET OP] Leasegegevens zijn persoonsgegevens (apparaat naar gebruiker). Beperk toegang en bewaartijd conform beleid.

---
id: ipam-concept-windows-server
title: IPAM in Windows Server: concept en onderdelen
category: windows-server
subcategory: Netwerk
description: Wat IP Address Management (IPAM) in Windows Server doet, hoe het DHCP en DNS inventariseert en welke voorwaarden gelden.
kind: concept
platform: Windows Server 2016/2019/2022
version: IPAM-functie
difficulty: gevorderd
tech: [IPAM, DHCP, DNS, PowerShell]
tags: [ipam, ip address management, ipam server, Install-WindowsFeature IPAM, Invoke-IpamGpoProvisioning, ip-adresbeheer, dhcp dns beheer centraal, ip-ruimte, address space, gpo provisioning]
wp: [B1-K2-W1, P2-K1-W1]
related: [dhcp-scope-beheren, dns-server-zones-records, dhcp-failover-reservations-scopes, windows-server-rollen-installeren]
rights: Lokale beheerder; Domain Admin voor GPO-provisioning
status: unverified
source: Microsoft Learn - IPAM overview | https://learn.microsoft.com/en-us/windows-server/networking/technologies/ipam/ipam-top | unverified | niet live gecontroleerd
---
## Doel

IPAM is een Windows Server-functie waarmee je IP-adresruimte, DHCP-servers en DNS-servers centraal ontdekt, bewaakt en beheert. Het verzamelt gegevens van beheerde servers en toont gebruik, conflicten en wijzigingen.

## Wanneer gebruik je dit?

- Er zijn meerdere DHCP- en DNS-servers en je wilt een centraal overzicht.
- Je zoekt IP-conflicten of overlappende scopes.
- Je moet een audit van IP-wijzigingen kunnen tonen.

## Kernpunten

| Onderwerp | Uitleg |
| --- | --- |
| IPAM-server | Server met de IPAM-functie |
| Beheerde servers | DHCP-, DNS- en domeincontrollers die worden ontdekt |
| Provisioning | Meestal via GPO's (handmatig of Group Policy based) |
| Beperking | De IPAM-server mag geen domeincontroller zijn |

## Commando's

Functie installeren:

```powershell change admin
Install-WindowsFeature -Name IPAM -IncludeManagementTools
```

GPO-provisioning (voor beheerde servers). Controleer de parameters in de documentatie voor jouw omgeving.

```powershell change admin
Invoke-IpamGpoProvisioning -Domain 'contoso.local' -GpoPrefixName 'IPAM' -IpamServerFqdn 'ipam01.contoso.local'
```

Controleren of de functie is geinstalleerd:

```powershell safe
Get-WindowsFeature -Name IPAM
```

## Voorbeeld

Contoso heeft drie DHCP-servers. Na het inrichten van IPAM toont het dashboard alle scopes, het gebruik en dubbele adresruimte in een overzicht.

```text output
Display Name  Name Install State
------------  ---- -------------
[X] IP Address Management (IPAM) Server IPAM Installed
```

## Veelvoorkomende fouten

- **IPAM op een domeincontroller.** Dit wordt niet ondersteund; gebruik een aparte server.
- **Beheerde servers niet bereikbaar.** Controleer GPO-provisioning en firewallregels.
- **Gegevens ontbreken.** De ontdekking en de gegevensverzameling zijn geplande taken die tijd nodig hebben.

## Controle achteraf

1. De beheerde servers staan op Unblocked of de gewenste status.
2. Het dashboard toont scopes en bezetting.

## Waarschuwingen

> [!VERIFIEER] Parameters van `Invoke-IpamGpoProvisioning` en de lijst met voorwaarden zijn niet live gecontroleerd; volg bij uitrol de documentatie.

---
id: rras-vpn-server-concept-windows
title: Remote Access en RRAS als VPN-server: concept en installatie
category: windows-server
subcategory: Netwerktoegang
description: Wat de Remote Access-rol en RRAS doen als VPN-server, welke protocollen worden gebruikt en hoe je de installatie en status controleert.
kind: concept
platform: Windows Server 2016/2019/2022
version: Remote Access-rol
difficulty: gevorderd
tech: [RRAS, VPN, PowerShell]
tags: [rras, routing and remote access, vpn server, Install-RemoteAccess, Get-RemoteAccess, sstp, ikev2, l2tp, pptp, remote access, vpn gebruikers, nps, Get-VpnServerConfiguration]
wp: [B1-K2-W1, P2-K1-W1]
related: [nps-radius-basis-windows, always-on-vpn-directaccess-concept, adcs-enterprise-ca-concept-installatie, windows-server-rollen-installeren, vpn-typen]
rights: Lokale beheerder; Domain Admin voor sommige instellingen
status: unverified
source: Microsoft Learn - Remote Access | https://learn.microsoft.com/en-us/windows-server/remote/remote-access/remote-access | unverified | niet live gecontroleerd
---
## Doel

De Remote Access-rol bevat Routing and Remote Access Service (RRAS). Daarmee draait een Windows Server als VPN-server voor externe gebruikers of voor site-to-site-verbindingen en als NAT- of routeringsdienst.

## Wanneer gebruik je dit?

- Een klein bedrijf heeft een eenvoudige VPN-oplossing nodig zonder aparte appliance.
- Je wilt VPN-authenticatie koppelen aan AD en NPS.
- Je beheert een bestaande RRAS-installatie.

## Kernpunten

| Onderwerp | Uitleg |
| --- | --- |
| Protocollen | SSTP (TLS over 443), IKEv2, L2TP/IPsec; PPTP is onveilig en verouderd |
| Authenticatie | Via Windows of via een RADIUS-server (NPS) |
| Certificaat | SSTP en IKEv2 vragen een servercertificaat met de juiste naam |
| Adressen | Statische pool of DHCP voor VPN-clients |

## Commando's

Functie installeren (voor VPN):

```powershell change admin
Install-WindowsFeature -Name RemoteAccess, DirectAccess-VPN -IncludeManagementTools
```

VPN-rol configureren:

```powershell change admin
Install-RemoteAccess -VpnType Vpn
```

Status controleren (alleen lezen):

```powershell safe
Get-RemoteAccess
```

```powershell safe
Get-VpnServerConfiguration -ErrorAction SilentlyContinue
```

## Voorbeeld

Een SSTP-VPN op poort 443 met een certificaat voor `vpn.contoso.nl`. Gebruikers authenticeren via NPS met groepslidmaatschap van `GG-VPN`.

```text output
VpnStatus : Installed
```

## Veelvoorkomende fouten

- **Certificaatnaam komt niet overeen.** Clients weigeren de verbinding als de naam niet in het certificaat staat.
- **Firewall.** Zet de benodigde poorten open (voor SSTP 443, voor IKEv2 UDP 500/4500).
- **PPTP gebruiken.** Niet doen; kies SSTP of IKEv2.
- **Geen route naar intern netwerk.** Controleer de adrespool en routes.

## Controle achteraf

1. Een testclient verbindt en bereikt een interne share.
2. De connectielog toont de gebruiker.
3. Het certificaat wordt tijdig vernieuwd.

## Waarschuwingen

> [!WAARSCHUWING] Een VPN-server staat aan het internet. Houd hem gepatcht, gebruik multifactorauthenticatie waar mogelijk en loggen is verplicht.

> [!VERIFIEER] Uitvoer en parameters van `Install-RemoteAccess` en `Get-RemoteAccess` zijn niet live gecontroleerd.

---
id: always-on-vpn-directaccess-concept
title: Always On VPN en DirectAccess: concept en keuze
category: windows-server
subcategory: Netwerktoegang
description: Verschillen tussen DirectAccess en Always On VPN, wat elk vereist en hoe je de status op een client bekijkt.
kind: concept
platform: Windows Server 2016/2019/2022, Windows 10/11
version: DirectAccess is verouderd; Always On VPN is de opvolger
difficulty: gevorderd
tech: [VPN, DirectAccess, PowerShell]
tags: [always on vpn, aovpn, directaccess, vpn profiel, device tunnel, user tunnel, Get-VpnConnection, Get-VpnConnectionTrigger, ikev2, intune, remote access, naadloze verbinding]
wp: [B1-K2-W1, P2-K1-W1]
related: [rras-vpn-server-concept-windows, nps-radius-basis-windows, intune-apparaatbeheer-concept, adcs-certificaatsjablonen-autoenrollment]
rights: Lezen op de client: gebruiker; inrichten: beheerders
status: unverified
source: Microsoft Learn - Always On VPN | https://learn.microsoft.com/en-us/windows-server/remote/remote-access/vpn/always-on-vpn/always-on-vpn-technology-overview | unverified | niet live gecontroleerd
---
## Doel

DirectAccess en Always On VPN zorgen dat een laptop buiten kantoor automatisch verbinding met het bedrijfsnetwerk maakt, zonder dat de gebruiker handmatig een VPN start. Always On VPN is de moderne opvolger en werkt ook zonder domeinlidmaatschap in combinatie met Intune.

## Wanneer gebruik je dit?

- Je moet kiezen tussen DirectAccess en Always On VPN voor een nieuwe uitrol.
- Je beheert bestaande DirectAccess-clients en plant migratie.
- Je beoordeelt de VPN-status op een client.

## Vergelijking

| Onderwerp | DirectAccess | Always On VPN |
| --- | --- | --- |
| Status | Verouderd | Aanbevolen |
| Clients | Windows Enterprise, domeinlid | Windows 10/11, ook Intune-beheerd |
| Protocol | IPsec (IPv6 en IPv4) | IKEv2, SSTP |
| Configuratie | Via GPO | Via profiel (Intune, PowerShell, SCCM) |
| Tunnels | Computer en gebruiker | Device tunnel en user tunnel |

## Commando's

VPN-verbindingen op een client bekijken (alleen lezen):

```powershell safe
Get-VpnConnection | Select-Object Name, ServerAddress, TunnelType, AuthenticationMethod, ConnectionStatus
```

Als alle gebruikers (met rechten):

```powershell safe admin
Get-VpnConnection -AllUserConnection | Select-Object Name, ServerAddress, ConnectionStatus
```

Eventlogs voor VPN-clientproblemen:

```powershell safe
Get-WinEvent -LogName 'Microsoft-Windows-RasClient/Operational' -MaxEvents 20 -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, Message
```

## Voorbeeld

Een bedrijf met 300 laptops migreert van DirectAccess naar Always On VPN met EAP-TLS-certificaten uit AD CS en NPS als RADIUS-server. De profielen worden met Intune uitgerold.

```text output
Name        ServerAddress   TunnelType AuthenticationMethod ConnectionStatus
----        -------------   ---------- -------------------- ----------------
Bedrijf-VPN vpn.contoso.nl  Ikev2      {Eap}                Connected
```

## Veelvoorkomende fouten

- **Certificaat ontbreekt of is verlopen.** EAP-TLS vereist een geldig gebruikers- of computercertificaat.
- **Profiel niet toegepast.** Controleer de uitrol in Intune of het script.
- **NPS-beleid sluit gebruiker uit.** Controleer netwerkbeleid en groepslidmaatschap.
- **DirectAccess op niet-ondersteunde clients.** Controleer de editie.

## Controle achteraf

1. De client verbindt automatisch na inloggen buiten kantoor.
2. Een interne resource is bereikbaar.
3. De serverlogs tonen een geslaagde authenticatie.

## Waarschuwingen

> [!VERIFIEER] Dit artikel is een conceptoverzicht. Controleer eisen en ondersteuningsstatus in de actuele Microsoft-documentatie voor nieuwe uitrol.

---
id: ad-global-catalog-beheer
title: Global Catalog: wat het doet, controleren en toewijzen
category: windows-server
subcategory: Active Directory
description: Wat een Global Catalog-server is, waarom inloggen ervan afhangt en hoe je GC-rollen controleert en een DC als GC instelt.
kind: concept
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, CMD]
tags: [global catalog, gc, universal group membership, 3268, 3269, IsGlobalCatalog, nltest, dsgetdc, gc toewijzen, forest zoeken, nTDSDSA options]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-sites-and-services-subnetten, dns-srv-records-dc-locator, ad-extra-domeincontroller-toevoegen, ad-rodc-concept, ad-domeincontroller-verwijderen-demoten]
rights: Lezen: domeingebruiker; instellen: Domain Admin of Enterprise Admin
status: official
source: Microsoft Learn - Global Catalog | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/planning-global-catalog-server-placement | official | niet live gecontroleerd
---
## Doel

Een Global Catalog (GC) bevat van elk domein in het forest een gedeeltelijke kopie van alle objecten, naast de volledige kopie van het eigen domein. Hij beantwoordt forestbrede zoekopdrachten (poort 3268) en levert het universele groepslidmaatschap bij het inloggen.

## Wanneer gebruik je dit?

- Inloggen duurt lang of mislukt als de verbinding met een andere site wegvalt.
- Je voegt een DC toe en bepaalt of hij GC moet zijn.
- Exchange, Outlook of een andere applicatie heeft een GC nodig.

## Commando's

Welke DC's zijn GC (alleen lezen):

```powershell safe
Get-ADDomainController -Filter * | Select-Object Name, Site, IsGlobalCatalog
```

Een GC vinden vanaf de client:

```cmd safe
nltest /dsgetdc:contoso.local /GC
```

Bereikbaarheid van de GC-poort:

```powershell safe
Test-NetConnection -ComputerName dc02.contoso.local -Port 3268
```

Een DC als GC instellen. Dit kan via Active Directory Sites and Services: NTDS Settings van de DC, Eigenschappen, optie Global Catalog. Via PowerShell is dit een attribuutwijziging:

```powershell change admin
$dsa = (Get-ADDomainController -Identity 'DC02').NTDSSettingsObjectDN
Set-ADObject -Identity $dsa -Replace @{options = 1}
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| Poort 3268 / 3269 | GC-zoekopdrachten, zonder en met TLS |
| `options` (attribuut) | Bit 1 betekent dat de DC een GC is |
| `IsGlobalCatalog` | Status van de DC |

## Voorbeeld

Een filiaal met een RODC gebruikt een lokale GC, anders moeten inlogpogingen over het WAN. DC02 in het filiaal krijgt de GC-rol; na replicatie toont de lijst `IsGlobalCatalog : True`.

```text output
Name Site       IsGlobalCatalog
---- ----       ---------------
DC01 Amsterdam             True
DC02 Rotterdam             True
```

## Veelvoorkomende fouten

- **GC nog niet volledig gerepliceerd.** Na het inschakelen duurt het even; de DC adverteert pas als hij klaar is.
- **De `options`-waarde overschrijft andere bits.** Lees de bestaande waarde eerst en wijzig alleen bit 1.
- **Alle DC's in een multi-domeinforest met Infrastructure Master-rol als GC.** Dat is bij een enkel domein geen probleem; bij meerdere domeinen speelt de plaatsing van de rol; zie het FSMO-artikel.

## Controle achteraf

1. De DC verschijnt als GC in de lijst.
2. Een testclient in de site vindt een lokale GC met `nltest /dsgetdc /GC`.

## Waarschuwingen

> [!WAARSCHUWING] Haal een GC nooit zomaar uit een site waarin applicaties afhankelijk zijn van lokale GC's. Controleer eerst de gevolgen.

> [!VERIFIEER] De waarde van het attribuut `options` is niet live gecontroleerd; gebruik bij twijfel de grafische weg via Sites and Services.

---
id: ad-dsrm-wachtwoord-herstelmodus
title: Directory Services Restore Mode (DSRM): wachtwoord instellen en herstelmodus gebruiken
category: windows-server
subcategory: Active Directory
description: Het DSRM-wachtwoord van een domeincontroller resetten met ntdsutil en de DC in herstelmodus starten voor onderhoud of herstel.
kind: procedure
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [Active Directory, ntdsutil, bcdedit]
tags: [dsrm, directory services restore mode, dsrm wachtwoord, set dsrm password, ntdsutil, bcdedit safeboot dsrepair, herstelmodus, ad herstel, SafeModeAdministratorPassword, offline onderhoud]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [ad-systemstate-backup-authoritative-restore, ad-extra-domeincontroller-toevoegen, ad-ntds-database-onderhoud, ad-domeincontroller-verwijderen-demoten]
rights: Domain Admin en lokale beheerder op de DC
status: official
source: Microsoft Learn - ntdsutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ntdsutil | official | niet live gecontroleerd
---
## Doel

DSRM is een speciale opstartmodus waarin Active Directory niet draait en de DC offline wordt onderhouden of hersteld. Je meldt je aan met een lokaal DSRM-wachtwoord dat tijdens de promotie is ingesteld. Dit wachtwoord is vaak vergeten.

## Wanneer gebruik je dit?

- Voor een systeemstatus-herstel of een authoritative restore.
- Voor offline onderhoud aan de AD-database.
- Je wilt controleren of het DSRM-wachtwoord nog bekend is.

## Commando's

DSRM-wachtwoord resetten (op de DC; je wordt gevraagd om het nieuwe wachtwoord):

```cmd change admin
ntdsutil "set dsrm password" "reset password on server null" quit quit
```

Eenmalig herstarten in DSRM:

```cmd change admin
bcdedit /set safeboot dsrepair
shutdown /r /t 0
```

Na het werk de normale opstartmodus herstellen en herstarten:

```cmd change admin
bcdedit /deletevalue safeboot
shutdown /r /t 0
```

Huidige opstartinstellingen bekijken:

```cmd safe admin
bcdedit /enum {current}
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `reset password on server null` | Reset het DSRM-wachtwoord van de lokale server |
| `safeboot dsrepair` | Start de DC in Directory Services Repair-modus |
| `bcdedit /deletevalue safeboot` | Zet normaal opstarten terug |

## Voorbeeld

Voor een authoritative restore reset je het wachtwoord, start je in DSRM, meldt je aan als `.\Administrator` met het DSRM-wachtwoord en voert herstel uit. Daarna herstel je de opstartmodus.

## Verwachte uitvoer

De tool vraagt twee keer om het nieuwe wachtwoord en bevestigt met een melding dat het wachtwoord is gewijzigd. De exacte tekst kan per versie verschillen.

## Veelvoorkomende fouten

- **Aanmelden met domeinaccount lukt niet.** In DSRM gebruik je het lokale account met het DSRM-wachtwoord, niet een domeinaccount.
- **DC blijft in DSRM starten.** De opstartvlag staat nog aan; verwijder hem met `bcdedit /deletevalue safeboot`.
- **Geen netwerk in DSRM.** Dat is normaal; zorg voor lokale toegang of een console.
- **Wachtwoord niet gedocumenteerd.** Bewaar het DSRM-wachtwoord in een beheerde kluis.

## Controle achteraf

1. De DC start weer normaal en NTDS en Netlogon draaien.
2. `dcdiag` en `repadmin /replsummary` zonder fouten.
3. Het nieuwe DSRM-wachtwoord staat in de kluis.

## Waarschuwingen

> [!WAARSCHUWING] Zorg voor console-toegang voordat je een DC in DSRM start; zonder netwerk kun je anders niet bij de server.

> [!VERIFIEER] Controleer de ntdsutil-syntax in de actuele documentatie voor je hem op een productie-DC uitvoert.

---
id: ad-ntds-database-onderhoud
title: De AD-database (ntds.dit): locatie, grootte en offline defragmentatie
category: windows-server
subcategory: Active Directory
description: Waar de AD-database en logbestanden staan, hoe je de grootte controleert en wanneer offline defragmentatie met ntdsutil zinvol is.
kind: procedure
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [Active Directory, ntdsutil, PowerShell]
tags: [ntds.dit, ntdsutil, offline defrag, compact, database grootte, edb.log, sysvol, ntds schijfruimte, activate instance ntds, files, integrity, ad database]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-dsrm-wachtwoord-herstelmodus, ad-systemstate-backup-authoritative-restore, ad-verouderde-accounts-computers-opruimen, ad-gezondheidscheck-procedure]
rights: Domain Admin en lokale beheerder op de DC
status: official
source: Microsoft Learn - ntdsutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ntdsutil | official | niet live gecontroleerd
---
## Doel

De AD-database `ntds.dit` staat standaard in `C:\Windows\NTDS`. Online defragmentatie gebeurt automatisch, maar maakt het bestand niet kleiner. Offline defragmentatie (compact) verkleint het bestand, wat zelden nodig is.

## Wanneer gebruik je dit?

- De schijf van de DC loopt vol en `ntds.dit` is veel groter dan de inhoud rechtvaardigt, bijvoorbeeld na het verwijderen van veel objecten.
- Je wilt weten waar de database staat voor back-up of verplaatsing.
- Je controleert de integriteit van de database.

## Commando's

De bestandslocatie en grootte bekijken (alleen lezen):

```powershell safe
Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters' | Select-Object 'DSA Working Directory', 'DSA Database file', 'Database log files path'
Get-ChildItem 'C:\Windows\NTDS' | Select-Object Name, @{n='MB';e={[math]::Round($_.Length/1MB)}}
```

Offline defragmentatie vereist dat AD DS is gestopt (of DSRM) en voldoende vrije schijfruimte. Eerst back-up maken. Concept:

```cmd danger admin
net stop ntds
ntdsutil "activate instance ntds" files "compact to D:\NTDS-compact" quit quit
```

Na succes kopieer je het gecompacteerde bestand over het originele `ntds.dit` en start je AD DS weer.

```cmd change admin
net start ntds
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `activate instance ntds` | Selecteert de AD-database |
| `files` | Submenu voor bestandsbewerkingen |
| `compact to <map>` | Schrijft een gedefragmenteerde kopie naar een lege map |

## Voorbeeld

`ntds.dit` is 14 GB terwijl na opschoning de werkelijke gegevens ruim 4 GB zijn. Na compactie op een tijdelijke schijf is het bestand ongeveer 4 GB; de beheerder vervangt het origineel nadat een back-up is gemaakt.

```text output
Name          MB
----          --
edb.log      10
ntds.dit   14336
```

## Veelvoorkomende fouten

- **Te weinig ruimte voor de compact-actie.** De doelschijf heeft ruimte nodig voor het nieuwe bestand.
- **Bestand vervangen zonder back-up.** Bij een mislukte kopie is de DC niet meer te starten.
- **Op alle DC's tegelijk uitvoeren.** Doe dit een voor een.
- **Verwachting dat de database vanzelf krimpt.** Dat gebeurt niet.

## Controle achteraf

1. AD DS start en `dcdiag` is schoon.
2. De bestandsgrootte is kleiner.
3. Replicatie met andere DC's werkt.

## Waarschuwingen

> [!GEVAAR] Offline defragmentatie raakt de kern van de DC. Maak eerst een systeemstatus-back-up en voer het alleen uit als er een aantoonbare reden is.

> [!VERIFIEER] De exacte menu-opdrachten van ntdsutil en de controle van de integriteit (`integrity`) zijn niet live gecontroleerd; test in een lab.

---
id: ad-adminsdholder-admincount
title: AdminSDHolder, SDProp en adminCount: beschermde accounts begrijpen
category: windows-server
subcategory: Active Directory
description: Hoe AD de rechten van beheerdersgroepen via AdminSDHolder beschermt, wat adminCount betekent en hoe je oude beschermde accounts opspoort.
kind: concept
platform: Windows Server 2016/2019/2022
version: Windows Server 2016-2022
difficulty: gevorderd
tech: [Active Directory, PowerShell]
tags: [adminsdholder, sdprop, admincount, beschermde groepen, protected groups, domain admins, overerving uitgeschakeld, delegatie werkt niet, security descriptor propagator, oude beheerders]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-delegation-of-control-ou, ad-tiering-model-admin-hardening, ad-verouderde-accounts-computers-opruimen, ad-account-lockout-diagnose]
rights: Lezen: domeingebruiker; wijzigen: Domain Admin
status: official
source: Microsoft Learn - Active Directory security groups | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/understand-security-groups | official | niet live gecontroleerd
---
## Doel

AD beschermt accounts in bepaalde beheerdersgroepen (zoals Domain Admins, Enterprise Admins en Account Operators). Het proces SDProp kopieert periodiek (standaard elk uur) de rechten van het object `CN=AdminSDHolder,CN=System` naar die accounts en schakelt overerving uit. Het attribuut `adminCount` wordt dan 1.

## Wanneer gebruik je dit?

- Een gedelegeerde servicedesk kan het wachtwoord van een bepaalde gebruiker niet resetten.
- Je zoekt accounts die ooit beheerder waren en nog beschermd zijn.
- Je beoordeelt een audit op overbodige beheerders.

## Commando's

Accounts met `adminCount` gelijk aan 1 (alleen lezen):

```powershell safe
Get-ADUser -Filter 'adminCount -eq 1' -Properties adminCount, MemberOf | Select-Object SamAccountName, Enabled, @{n='Groepen';e={$_.MemberOf.Count}}
```

De huidige leden van Domain Admins:

```powershell safe
Get-ADGroupMember -Identity 'Domain Admins' | Select-Object Name, SamAccountName, objectClass
```

Een oud account dat niet meer in een beschermde groep zit, kan `adminCount = 1` houden en overerving uit hebben. Herstellen betekent het attribuut resetten en overerving weer aanzetten; doe dat alleen na controle.

```powershell change admin
Set-ADUser -Identity 'oud.beheerder' -Clear adminCount
```

## Parameters

| Begrip | Betekenis |
| --- | --- |
| AdminSDHolder | Object met de sjabloon-ACL voor beschermde accounts |
| SDProp | Proces dat de ACL elk uur toepast |
| `adminCount` | 1 betekent dat het object (ooit) beschermd is |

## Voorbeeld

Een voormalige beheerder is uit Domain Admins gehaald maar staat nog met `adminCount = 1`. De servicedesk kan zijn wachtwoord niet resetten, omdat overerving van de OU-delegatie is uitgeschakeld. Na het herstellen van de overerving lukt dat wel.

```text output
SamAccountName  Enabled Groepen
--------------  ------- -------
oud.beheerder   True    0
```

## Veelvoorkomende fouten

- **Alleen `adminCount` wissen.** Overerving op het object blijft dan uit; zet die ook weer aan.
- **Het wissen bij actieve leden.** SDProp zet de waarde terug.
- **De sjabloon wijzigen.** Een wijziging van de AdminSDHolder-ACL werkt op alle beschermde accounts.

## Controle achteraf

1. De delegatietest voor een gewone gebruiker slaagt.
2. De lijst met beschermde accounts bevat alleen actuele beheerders.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig de ACL van AdminSDHolder alleen met een goedgekeurd plan; het raakt alle beheerdersaccounts.

> [!INFO] Dit artikel is voor beheer. Over aanvalsrisico's rond beheerdersgroepen staat meer in de beveiligingsartikelen over tiering.
