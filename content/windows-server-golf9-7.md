---
id: wsrv-iis-central-certificate-store-ccs
title: IIS Central Certificate Store (CCS) configureren voor meerdere webservers
category: windows-server
subcategory: IIS & Webhosting
description: Beheer TLS-certificaten centraal op een SMB-share met IIS Central Certificate Store zodat meerdere webservers automatisch dezelfde PFX-bestanden gebruiken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, IIS, TLS, PKI]
tags: [iis, ccs, central certificate store, tls, ssl, sni, pfx, webfarm, certificaten, smb]
wp: [B1-K2-W1, P2-K1-W2]
related: [iis-https-binding-certificaat-sni-controleren, wsrv-iis-shared-configuration-webfarm, adcs-enterprise-ca-concept-installatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een IIS-webfarm met meerdere nodes kost het handmatig importeren en vernieuwen van TLS-certificaten in de lokale certificaatopslag veel tijd en ontstaan er snel verschillen tussen servers. Met Central Certificate Store (CCS) slaat IIS certificaten als `.pfx`-bestanden op in één centrale map of SMB-share, waarbij IIS op basis van de hostnaam uit de Server Name Indication (SNI)-header automatisch het juiste certificaat laadt.

Wanneer je een certificaat op de centrale share vervangt door een vernieuwde versie met dezelfde bestandsnaam, detecteert IIS de wijziging zonder dat je elke webserver afzonderlijk hoeft aan te passen of bindingen opnieuw hoeft te koppelen. Voor domein- en wildcardcertificaten hanteert CCS vaste naamgevingsconventies.

| Bestandsnaam op CCS-share | Gematchte hostnamen | Opmerking |
| --- | --- | --- |
| `www.contoso.nl.pfx` | `www.contoso.nl` | Exacte hostnaam-match heeft voorrang |
| `_.contoso.nl.pfx` | `app.contoso.nl`, `api.contoso.nl` | Underscore vervangt wildcard `*` in bestandsnaam |
| `portal.intern.contoso.local.pfx` | `portal.intern.contoso.local` | Hoofdletterongevoelig op NTFS/SMB |

## Stappenplan

Installeer eerst de IIS-rolfunctie `Web-CertProvider` op elke webserver in de farm en controleer of de centrale SMB-share bereikbaar is.

```powershell change admin
Install-WindowsFeature -Name Web-CertProvider
Import-Module WebAdministration
Test-Path -Path "\\SRV-FS01.contoso.local\IIS-Certs$"
```

Schakel daarna Central Certificate Store in en configureer het UNC-pad, het serviceaccount met leesrechten op de share en het gedeelde wachtwoord waarmee de `.pfx`-bestanden zijn versleuteld. Gebruik `Read-Host -AsSecureString` zodat wachtwoorden niet in tekstvorm in scripts of de commandogeschiedenis belanden.

```powershell change admin
$shareCred = Get-Credential -UserName "CONTOSO\svc-iisccs" -Message "Voer wachtwoord voor CCS-shareaccount in"
$pfxWachtwoord = Read-Host -Prompt "Voer het PFX-privésleutelwachtwoord in" -AsSecureString

$sharePlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($shareCred.Password)
)
$pfxPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [Runtime.InteropServices.Marshal]::SecureStringToBSTR($pfxWachtwoord)
)

Enable-WebCentralCertProvider `
    -CertStoreLocation "\\SRV-FS01.contoso.local\IIS-Certs$" `
    -UserName $shareCred.UserName `
    -Password $sharePlain `
    -PrivateKeyPassword $pfxPlain

Clear-Variable -Name sharePlain, pfxPlain
```

Koppel vervolgens een HTTPS-binding met zowel SNI als Central Certificate Store (`-SslFlags 3` combineert SNI `1` en CCS `2`) aan de website.

```powershell change admin
New-WebBinding -Name "ContosoPortal" `
    -Protocol https `
    -Port 443 `
    -HostHeader "portal.contoso.nl" `
    -SslFlags 3
```

## Voorbeeld

Onderstaande uitvoer op webserver `SRV-WEB01.contoso.local` toont een actieve CCS-configuratie en de herkende certificaten vanaf de centrale share.

```text output
PS C:\> Get-WebCentralCertProvider

Enabled           : True
CertStoreLocation : \\SRV-FS01.contoso.local\IIS-Certs$
UserName          : CONTOSO\svc-iisccs
PollingInterval   : 00:05:00

PS C:\> Get-WebCentralCertProviderCertInfo | Select-Object FileName, Subject, NotAfter, HasPrivateKey

FileName             Subject              NotAfter            HasPrivateKey
--------             -------              --------            -------------
_.contoso.nl.pfx     CN=*.contoso.nl      15-11-2027 23:59:59          True
portal.contoso.nl.pfx CN=portal.contoso.nl 01-06-2027 23:59:59          True
```

## Veelvoorkomende fouten

- **Verkeerde bestandsnaam voor wildcardcertificaten:** Windows staat geen `*` toe in bestandsnamen; gebruik altijd een underscore zoals `_.contoso.nl.pfx`, anders vindt IIS het certificaat niet.
- **Ongelijk PFX-wachtwoord:** Alle `.pfx`-bestanden in de CCS-map moeten met hetzelfde privésleutelwachtwoord zijn geëxporteerd, anders mislukt de TLS-handshake met een fout in het Application-logboek.
- **Ontbrekende SNI-vlag op de binding:** Zonder `SslFlags 2` of `3` gebruikt IIS de lokale certificaatopslag in plaats van CCS. Controleer bestaande bindingen met `Get-WebBinding`.
- **Onvoldoende NTFS- of share-rechten:** Het geconfigureerde account (`CONTOSO\svc-iisccs`) heeft minimaal *Read*-rechten nodig op zowel de SMB-share als de onderliggende NTFS-map.

## Controle achteraf

Controleer de status van de CCS-provider, de ingelezen certificaten en de SSL-vlaggen van de HTTPS-bindingen.

```powershell safe
Import-Module WebAdministration
Get-WebCentralCertProvider
Get-WebCentralCertProviderCertInfo | Format-Table FileName, Subject, NotAfter, HasPrivateKey -AutoSize
Get-WebBinding -Protocol https | Select-Object bindingInformation, sslFlags
```

Verifieer dat `Enabled` op `True` staat, `HasPrivateKey` voor elk certificaat `True` is en `sslFlags` de waarde `2` of `3` toont. Test daarna een HTTPS-verbinding naar de hostnaam vanaf een client en controleer of het juiste certificaat wordt aangeboden.
---
id: wsrv-iis-application-pool-recycling-identiteit
title: IIS Application Pool recycling, idle timeout en gMSA-identiteit afstemmen
category: windows-server
subcategory: IIS & Webhosting
description: Stem recycling-tijden, idle timeout en een Group Managed Service Account (gMSA) op IIS Application Pools af voor stabiele en veilige webapplicaties.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, IIS, Active Directory, gMSA]
tags: [iis, application pool, recycling, idle timeout, gmsa, w3wp, webadministration, identiteit, performance, beveiliging]
wp: [B1-K2-W1, P2-K1-W2]
related: [iis-app-pool-diagnose, ad-gmsa-gebruik-beheren, wsrv-iis-windows-authentication-kerberos]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard herstart IIS elke Application Pool elke 1740 minuten (29 uur) en schakelt het worker-proces (`w3wp.exe`) na 20 minuten inactiviteit uit. In productieomgevingen leidt het verschuivende 29-uursinterval ertoe dat recycling midden op de werkdag plaatsvindt, wat sessies kan verbreken of een trage cold-start veroorzaakt.

Door een vast nachtelijk recycling-tijdstip in te stellen, de `idleTimeout` bewust te kiezen en de pool te draaien onder een Group Managed Service Account (gMSA) in plaats van een regulier domeinaccount, verhoog je zowel de beschikbaarheid als de beveiliging. Een gMSA roteert zijn eigen wachtwoord automatisch via Active Directory.

| Instelling | Standaardwaarde | Aanbevolen voor productie | Effect |
| --- | --- | --- | --- |
| `periodicRestart.time` | `1.05:00:00` (1740 min) | `00:00:00` (uit) + vast tijdstip | Voorkomt recycling tijdens werktijd |
| `periodicRestart.schedule` | Leeg | Bijv. `03:30:00` | Voorspelbare herstart buiten piekuren |
| `processModel.idleTimeout` | `00:20:00` | `00:00:00` of `Suspend` | Voorkomt cold-start na korte stilte |
| `processModel.identityType` | `ApplicationPoolIdentity` | `SpecificUser` (met gMSA) | Veilige AD/SQL-toegang zonder handmatig wachtwoordbeheer |

## Stappenplan

Controleer eerst of de gMSA op de webserver beschikbaar is en inspecteer de huidige instellingen van de Application Pool.

```powershell safe
Import-Module ActiveDirectory, WebAdministration
Test-ADServiceAccount -Identity "gMSA-WebApp"
Get-ItemProperty -Path "IIS:\AppPools\ContosoAppPool" |
    Select-Object name, managedRuntimeVersion, startMode
```

Schakel het verschuivende 1740-minuteninterval uit, plan een vaste nachtelijke recycle om `03:30`, schakel de idle timeout uit voor constante responsiviteit en log alle recycle-oorzaken naar het Event Log.

```powershell change admin
Import-Module WebAdministration
$poolPad = "IIS:\AppPools\ContosoAppPool"

# Verschuivend interval uitschakelen en vast nachtelijk tijdstip instellen
Set-ItemProperty -Path $poolPad -Name "recycling.periodicRestart.time" -Value ([TimeSpan]::Zero)
Clear-ItemProperty -Path $poolPad -Name "recycling.periodicRestart.schedule"
New-ItemProperty -Path $poolPad -Name "recycling.periodicRestart.schedule" -Value @{value="03:30:00"}

# Idle timeout uitschakelen en pool direct laten starten
Set-ItemProperty -Path $poolPad -Name "processModel.idleTimeout" -Value ([TimeSpan]::Zero)
Set-ItemProperty -Path $poolPad -Name "startMode" -Value "AlwaysRunning"

# Alle recycling-redenen loggen in het System-gebeurtenislogboek
Set-ItemProperty -Path $poolPad -Name "recycling.logEventOnRecycle" `
    -Value "Time,Requests,Schedule,Memory,IsapiUnhealthy,OnDemand,ConfigChange,PrivateMemory"
```

Koppel vervolgens de gMSA als identiteit aan de Application Pool. Bij een gMSA laat je het wachtwoord leeg (eindig de gebruikersnaam altijd met `$`) en herstart je de pool.

```powershell change admin
$poolPad = "IIS:\AppPools\ContosoAppPool"
Set-ItemProperty -Path $poolPad -Name "processModel.identityType" -Value "SpecificUser"
Set-ItemProperty -Path $poolPad -Name "processModel.userName" -Value "CONTOSO\gMSA-WebApp$"
Set-ItemProperty -Path $poolPad -Name "processModel.password" -Value ""

Restart-WebAppPool -Name "ContosoAppPool"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` laat zien dat de gMSA actief is en de Application Pool draait met de nieuwe recycling- en timeout-instellingen.

```text output
PS C:\> Get-ItemProperty IIS:\AppPools\ContosoAppPool | Select-Object Name, StartMode, @{n='Identity';e={$_.processModel.userName}}, @{n='IdleTimeout';e={$_.processModel.idleTimeout}}, @{n='PeriodicTime';e={$_.recycling.periodicRestart.time}}

Name           : ContosoAppPool
StartMode      : AlwaysRunning
Identity       : CONTOSO\gMSA-WebApp$
IdleTimeout    : 00:00:00
PeriodicTime   : 00:00:00

PS C:\> Get-ItemProperty IIS:\AppPools\ContosoAppPool -Name recycling.periodicRestart.schedule | Select-Object -ExpandProperty Collection

value
-----
03:30:00
```

## Veelvoorkomende fouten

- **Dollar-teken vergeten bij gMSA-naam:** Zonder afsluitende `$` (zoals `CONTOSO\gMSA-WebApp$`) behandelt Windows het account als een normaal gebruikersaccount en stopt de Application Pool direct met HTTP 503.
- **Webserver niet gemachtigd voor gMSA-wachtwoord:** Als `Test-ADServiceAccount` `False` geeft, moet het computerobject van de webserver eerst worden toegevoegd aan `PrincipalsAllowedToRetrieveManagedPassword` in Active Directory en daarna opnieuw opstarten (of het Kerberos-ticket vernieuwen).
- **Ontbrekende NTFS-rechten op webroot:** Na het wisselen van `ApplicationPoolIdentity` naar een gMSA moet je de gMSA expliciet leesrechten (en schrijfrechten op upload- of logmappen) geven op `C:\inetpub\wwwroot\<site>`.
- **Te krappe private memory-limiet:** Een te lage geheugenlimiet veroorzaakt onverwachte recycles tijdens piekbelasting; controleer Event ID 5074 t/m 5080 in het System-logboek om de exacte oorzaak te zien.

## Controle achteraf

Controleer de status van de Application Pool, het draaiende `w3wp.exe`-proces en recente recycle-gebeurtenissen van bron `WAS`.

```powershell safe
Import-Module WebAdministration
Get-WebAppPoolState -Name "ContosoAppPool"
Get-ChildItem IIS:\AppPools\ContosoAppPool\WorkerProcesses | Select-Object processId, state
Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='Microsoft-Windows-WAS'} -MaxEvents 10 |
    Select-Object TimeCreated, Id, Message
```

Controleer dat de status `Started` is, er een actief `WorkerProcesses`-record met `processId` zichtbaar is en er geen foutmeldingen over aanmeldingsfouten (zoals Event ID 5021) in het System-logboek verschijnen.
---
id: wsrv-iis-failed-request-tracing-freb
title: IIS Failed Request Tracing (FREB) inschakelen voor het opsporen van HTTP 500-fouten
category: windows-server
subcategory: IIS & Webhosting
description: Schakel Failed Request Tracing in IIS in om stap voor stap te achterhalen welke module of handler een HTTP 500-fout of trage aanvraag veroorzaakt.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, IIS, Diagnostics]
tags: [iis, freb, failed request tracing, http 500, troubleshooting, xml, logging, asp.net, modules, diagnostics]
wp: [B1-K2-W2, P2-K2-W1]
related: [iis-app-pool-diagnose, windows-server-iis-logbestanden-rotatie-analyse, wsrv-iis-application-pool-recycling-identiteit]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard IIS-toegangslogboek toont bij een storing vaak alleen een statuscode zoals `500.19` of `500.0`, zonder zichtbaar te maken in welke pipeline-stap of module het verzoek strandde. Met Failed Request Tracing (FREB, voorheen Failed Request Event Buffering) legt IIS de volledige levenscyclus van een mislukte of trage aanvraag vast in een gestructureerd XML-bestand.

Omdat FREB alleen naar schijf schrijft wanneer een aanvraag aan een ingestelde regel voldoet — bijvoorbeeld statuscode `500-599` of een verwerkingstijd boven 5 seconden — blijft de prestatie-impact op productieservers beperkt. Vergeet niet de traceerregels na afronding van de diagnose weer uit te schakelen zodat er geen gevoelige headers of grote hoeveelheden XML-bestanden achterblijven.

| Parameter / Regelonderdeel | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| `statusCodes` | `500-599` of `401.2,500` | Triggert trace alleen bij opgegeven HTTP-(sub)statuscodes |
| `timeTaken` | `00:00:05` | Triggert trace wanneer een verzoek langer duurt dan 5 seconden |
| `verbosity` | `Verbose` of `Error` | Bepaalt detailniveau van vastgelegde events per module |
| `maxLogFiles` | `50` | Maximaal aantal opgeslagen `fr*.xml`-bestanden per site |

## Stappenplan

Installeer eerst de IIS-functie `Web-Http-Tracing` als deze nog niet op de server aanwezig is.

```powershell change admin
Install-WindowsFeature -Name Web-Http-Tracing
Import-Module WebAdministration
```

Schakel Failed Request Tracing op siteniveau in voor de doelwebsite (in dit voorbeeld `ContosoPortal`) en stel het pad en het maximum aantal logbestanden in.

```powershell change admin
$siteNaam = "ContosoPortal"

Set-WebConfigurationProperty `
    -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.applicationHost/sites/site[@name='$siteNaam']/traceFailedRequestsLogging" `
    -Name "enabled" -Value $true

Set-WebConfigurationProperty `
    -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.applicationHost/sites/site[@name='$siteNaam']/traceFailedRequestsLogging" `
    -Name "directory" -Value "C:\inetpub\logs\FailedReqLogFiles"

Set-WebConfigurationProperty `
    -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.applicationHost/sites/site[@name='$siteNaam']/traceFailedRequestsLogging" `
    -Name "maxLogFiles" -Value 50
```

Voeg daarna een traceerregel toe die alle paden (`*`) voor HTTP-statuscodes `500-599` vastlegt binnen de meest relevante trace-providers (`WWW Server`, `ASPNET`, `ISAPI Extension`).

```powershell change admin
$sitePad = "IIS:\Sites\ContosoPortal"

Add-WebConfigurationProperty `
    -PSPath $sitePad `
    -Filter "system.webServer/tracing/traceFailedRequests" `
    -Name "." `
    -Value @{ path = "*" }

Set-WebConfigurationProperty `
    -PSPath $sitePad `
    -Filter "system.webServer/tracing/traceFailedRequests/add[@path='*']/failureDefinitions" `
    -Name "statusCodes" -Value "500-599"

Add-WebConfigurationProperty `
    -PSPath $sitePad `
    -Filter "system.webServer/tracing/traceFailedRequests/add[@path='*']/traceAreas" `
    -Name "." `
    -Value @{
        provider  = "WWW Server"
        areas     = "Authentication,Security,Filter,StaticFile,CGI,Compression,Cache,RequestNotifications,Module,FastCGI"
        verbosity = "Verbose"
    }
```

Reproduceer nu de HTTP 500-fout en lees de nieuwste `fr*.xml`-bestanden uit met PowerShell.

```powershell safe
$siteId = (Get-Website -Name "ContosoPortal").Id
$logMap = "C:\inetpub\logs\FailedReqLogFiles\W3SVC$siteId"

Get-ChildItem -Path $logMap -Filter "fr*.xml" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 5 Name, LastWriteTime, Length
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` haalt uit het meest recente FREB-bestand de kerngegevens van een opgetreden `500.19`-fout naar boven.

```text output
PS C:\> [xml]$freb = Get-Content "C:\inetpub\logs\FailedReqLogFiles\W3SVC2\fr000001.xml"
PS C:\> $freb.failedRequest | Select-Object url, statusCode, appPoolId, processId

url                                statusCode appPoolId      processId
---                                ---------- ---------      ---------
https://portal.contoso.nl:443/api/ 500.19     ContosoAppPool 4812

PS C:\> $freb.failedRequest.Event | Where-Object { $_.System.Level -eq "2" } |
>>   ForEach-Object { $_.EventData.Data | Where-Object { $_.Name -in @("ModuleName","Notification","HttpStatus","HttpSubStatus","ConfigError") } }

Name          #text
----          -----
ModuleName    IIS Web Core
Notification  BEGIN_REQUEST
HttpStatus    500
HttpSubStatus 19
ConfigError   Cannot add duplicate collection entry of type 'add'
```

## Veelvoorkomende fouten

- **Geen `fr*.xml`-bestanden aangemaakt:** Controleer of tracing op *beide* niveaus actief is: zowel `traceFailedRequestsLogging.enabled = $true` op siteniveau als minimaal één regel in `traceFailedRequests` met een geldige `statusCodes` of `timeTaken`.
- **`maxLogFiles`-limiet bereikt:** Zodra het ingestelde maximum aantal bestanden in `W3SVC<id>` vol is, stopt FREB met het schrijven van nieuwe logs tot je oude bestanden verwijdert of de limiet verhoogt.
- **Ontbrekende `freb.xsl` bij openen in browser:** Voor een leesbare weergave in een browser moet het bestand `freb.xsl` in dezelfde map staan als de XML-logs; op servers zonder browser lees je de XML sneller uit via PowerShell.
- **Vergeten tracing uit te zetten na diagnose:** Langdurig tracen met brede statuscodes zoals `200-599` vult schijfruimte snel en kan gevoelige cookies of autorisatieheaders op schijf bewaren.

## Controle achteraf

Schakel na het oplossen van het probleem de FREB-logging weer uit en verifieer dat `enabled` op `False` staat.

```powershell change admin
Set-WebConfigurationProperty `
    -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.applicationHost/sites/site[@name='ContosoPortal']/traceFailedRequestsLogging" `
    -Name "enabled" -Value $false
```

```powershell safe
Get-WebConfigurationProperty `
    -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.applicationHost/sites/site[@name='ContosoPortal']/traceFailedRequestsLogging" `
    -Name "enabled" | Select-Object Value
```

Controleer dat `Value` op `False` staat en ruim tijdelijke `fr*.xml`-bestanden in `C:\inetpub\logs\FailedReqLogFiles\W3SVC<id>` op zodra de incidentanalyse is afgerond.
---
id: wsrv-iis-shared-configuration-webfarm
title: IIS Shared Configuration opzetten voor een consistente webfarm
category: windows-server
subcategory: IIS & Webhosting
description: Synchroniseer applicationHost.config en administration.config over meerdere IIS-webservers via een centrale SMB-share met Shared Configuration.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, IIS, SMB, Webfarm]
tags: [iis, shared configuration, webfarm, applicationhost.config, redirection.config, smb, load balancing, iisadministration, synchronisatie]
wp: [B1-K2-W1, P2-K1-W2]
related: [wsrv-iis-central-certificate-store-ccs, windows-server-iis-arr-reverse-proxy, wsrv-iis-backup-restore-appcmd]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een webfarm achter een load balancer moeten alle IIS-servers exact dezelfde sites, Application Pools, URL Rewrite-regels en authenticatie-instellingen gebruiken. Met IIS Shared Configuration verwijs je elke webserver via het lokale bestand `redirection.config` naar één gedeelde `applicationHost.config` en `administration.config` op een centrale SMB-share.

Zodra een beheerder op één node een instelling wijzigt, slaat IIS die op in de centrale configuratie en laden de overige nodes de wijziging binnen enkele seconden in. Omdat gevoelige velden zoals wachtwoorden in `applicationHost.config` zijn versleuteld, moeten alle nodes dezelfde IIS-encryptiesleutels (`iisConfigurationKey` en `iisWasKey`) delen.

| Bestand | Locatie | Functie |
| --- | --- | --- |
| `applicationHost.config` | Centrale SMB-share | Bevat sites, bindings, app pools en globale IIS-modules |
| `administration.config` | Centrale SMB-share | Bevat IIS Manager-delegatie en extensies |
| `redirection.config` | Lokaal (`%windir%\System32\inetsrv\config\`) | Verwijst de lokale IIS-node naar het UNC-pad |
| `iisConfigurationKey` / `iisWasKey` | MachineKey-opslag op elke node | Ontsleutelt wachtwoorden uit gedeelde configuratie |

## Stappenplan

Bereid op de primaire webserver (`SRV-WEB01`) eerst de gedeelde configuratiemap voor, kopieer de huidige configuratiebestanden en exporteer de versleutelingssleutels met `aspnet_regiis.exe`. Bewaar de sleutelexport tijdelijk op een beveiligde locatie en verwijder deze na import op alle nodes.

```powershell change admin
$sharePad = "\\SRV-FS01.contoso.local\IIS-SharedConfig$"
Copy-Item -Path "C:\Windows\System32\inetsrv\config\applicationHost.config" -Destination $sharePad -Force
Copy-Item -Path "C:\Windows\System32\inetsrv\config\administration.config" -Destination $sharePad -Force
```

```cmd admin
%windir%\Microsoft.NET\Framework64\v4.0.30319\aspnet_regiis.exe -px "iisConfigurationKey" "C:\Temp\iisConfigKey.xml" -pri
%windir%\Microsoft.NET\Framework64\v4.0.30319\aspnet_regiis.exe -px "iisWasKey" "C:\Temp\iisWasKey.xml" -pri
```

Importeer op de overige webservers (`SRV-WEB02`, `SRV-WEB03`) dezelfde sleutels voordat je Shared Configuration inschakelt. Zorg dat op alle nodes dezelfde IIS-rolfuncties en extensies (zoals URL Rewrite) zijn geïnstalleerd.

```cmd admin
%windir%\Microsoft.NET\Framework64\v4.0.30319\aspnet_regiis.exe -pi "iisConfigurationKey" "C:\Temp\iisConfigKey.xml"
%windir%\Microsoft.NET\Framework64\v4.0.30319\aspnet_regiis.exe -pi "iisWasKey" "C:\Temp\iisWasKey.xml"
```

Schakel vervolgens op elke webserver Shared Configuration in met `Enable-IISSharedConfig` uit de module `IISAdministration`. Het commando vraagt interactief om het wachtwoord van het opgegeven share-account.

```powershell change admin
Import-Module IISAdministration
Enable-IISSharedConfig `
    -PhysicalPath "\\SRV-FS01.contoso.local\IIS-SharedConfig$" `
    -UserName "CONTOSO\svc-iisconfig" `
    -DontCopyRemoteKeys:$true
```

Herstart de Windows Process Activation Service (`WAS`) en de World Wide Web Publishing Service (`W3SVC`) op elke node zodat de gedeelde configuratie direct actief wordt.

```powershell change admin
Restart-Service -Name WAS -Force
Start-Service -Name W3SVC
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB02.contoso.local` toont de actieve omleiding in `redirection.config` na het koppelen aan de centrale share.

```text output
PS C:\> Import-Module WebAdministration
PS C:\> Get-WebConfigurationProperty -PSPath "MACHINE/REDIRECTION" -Filter "configurationRedirection" -Name "*" |
>>   Select-Object enabled, path, userName

enabled path                                        userName
------- ----                                        --------
   True \\SRV-FS01.contoso.local\IIS-SharedConfig$  CONTOSO\svc-iisconfig

PS C:\> Get-Service WAS, W3SVC

Status   Name               DisplayName
------   ----               -----------
Running  W3SVC              World Wide Web Publishing Service
Running  WAS                Windows Process Activation Service
```

## Veelvoorkomende fouten

- **Ontbrekende modules op secundaire nodes:** Als een node bijvoorbeeld de URL Rewrite-module mist terwijl die wel in `applicationHost.config` staat, starten `W3SVC` en websites op die node niet meer op met HTTP 500.19.
- **Sleutelmismatch (`Bad Data`):** Als `iisConfigurationKey` of `iisWasKey` niet op alle nodes identiek is geïmporteerd, kan IIS versleutelde app-pool-wachtwoorden niet lezen en weigeren pools te starten.
- **Geen hoge beschikbaarheid voor de SMB-share:** Als de fileserver met `IIS-SharedConfig$` uitvalt, kunnen IIS-nodes geen configuratiewijzigingen lezen en mislukken nieuwe worker-starts. Gebruik bij voorkeur een Scale-Out File Server (SOFS) of DFS-oplossing met redundante opslag.
- **Lokale SSL-bindings zonder CCS:** Wanneer elke node eigen lokale certificaat-thumbprints heeft, breken HTTPS-bindingen in een gedeelde `applicationHost.config`. Combineer Shared Configuration daarom met Central Certificate Store (CCS).

## Controle achteraf

Verifieer op elke node dat Shared Configuration actief is, de diensten draaien en een testwijziging direct op alle nodes zichtbaar is.

```powershell safe
Import-Module WebAdministration
Get-WebConfigurationProperty -PSPath "MACHINE/REDIRECTION" -Filter "configurationRedirection" -Name "*" |
    Select-Object enabled, path, userName
Get-Website | Select-Object Name, State, PhysicalPath
```

Controleer dat `enabled` op `True` staat, `path` naar het juiste UNC-pad verwijst en alle verwachte websites de status `Started` hebben. Verwijder na verificatie de tijdelijke sleutelbestanden (`C:\Temp\iisConfigKey.xml` en `C:\Temp\iisWasKey.xml`) van elke server.
---
id: wsrv-iis-ftp-over-tls-ftps-inrichten
title: IIS FTP-server met TLS (FTPS) en gebruikersisolatie configureren
category: windows-server
subcategory: IIS & Webhosting
description: Richt een IIS FTP-site veilig in met verplichte TLS-versleuteling (FTPS), een vaste passieve poortrange en gebruikersisolatie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, IIS, FTPS, TLS, Firewall]
tags: [iis, ftp, ftps, tls, ssl, gebruikersisolatie, firewall, passieve poorten, webadministration, bestandsoverdracht]
wp: [B1-K2-W1, P2-K1-W2]
related: [iis-https-binding-certificaat-sni-controleren, adcs-enterprise-ca-concept-installatie, windows-server-iis-logbestanden-rotatie-analyse]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard FTP verstuurt gebruikersnamen, wachtwoorden en bestandsinhoud onversleuteld over het netwerk. Wanneer een legacy-koppeling of externe partner toch FTP vereist, dwing je in IIS versleuteling af met FTP over TLS (FTPS) op zowel het control- als het datakanaal.

Daarnaast voorkom je met gebruikersisolatie (`IsolateRootDirectoryOnly`) dat ingelogde gebruikers buiten hun eigen thuismap kunnen navigeren. Door ook een vaste passieve poortrange in te stellen en deze gericht open te zetten in Windows Defender Firewall, blijft FTPS betrouwbaar werken achter firewalls en NAT.

| Instelling | Aanbevolen waarde | Doel |
| --- | --- | --- |
| `controlChannelPolicy` | `SslRequire` | Verplicht TLS bij aanmelden en FTP-commando's |
| `dataChannelPolicy` | `SslRequire` | Verplicht TLS bij maplijsten en bestandsoverdracht |
| `userIsolation.mode` | `IsolateRootDirectoryOnly` | Beperkt gebruiker tot eigen map onder `LocalUser\<gebruiker>` |
| `lowDataChannelPort` / `highDataChannelPort` | `50000` - `50100` | Voorspelbare passieve poorten voor firewallregels |

## Stappenplan

Installeer eerst de IIS FTP-rolfuncties en maak de hoofdmap en gebruikersmappen aan. Bij `IsolateRootDirectoryOnly` verwacht IIS een submap `LocalUser\<gebruikersnaam>` (of `<domein>\<gebruikersnaam>` bij domeinaccounts).

```powershell change admin
Install-WindowsFeature -Name Web-Ftp-Server, Web-Ftp-Service, Web-Ftp-Ext
Import-Module WebAdministration

New-Item -Path "C:\FTP\ContosoFTPS\LocalUser\ftpuser01" -ItemType Directory -Force | Out-Null
```

Zoek de thumbprint op van het geldige TLS-certificaat in `Cert:\LocalMachine\My`, maak de FTP-site aan en configureer FTPS, basisauthenticatie, autorisatie en gebruikersisolatie.

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date) } |
    Select-Object Subject, Thumbprint, NotAfter
```

```powershell change admin
$siteNaam = "ContosoFTPS"
$certHash = (Get-ChildItem Cert:\LocalMachine\My | Where-Object { $_.Subject -like "*ftp.contoso.nl*" } | Select-Object -First 1).Thumbprint

New-WebFtpSite -Name $siteNaam -Port 21 -PhysicalPath "C:\FTP\ContosoFTPS" -Force

# Verplichte TLS op zowel control- als datakanaal
Set-ItemProperty "IIS:\Sites\$siteNaam" -Name ftpServer.security.ssl.controlChannelPolicy -Value "SslRequire"
Set-ItemProperty "IIS:\Sites\$siteNaam" -Name ftpServer.security.ssl.dataChannelPolicy -Value "SslRequire"
Set-ItemProperty "IIS:\Sites\$siteNaam" -Name ftpServer.security.ssl.serverCertHash -Value $certHash
Set-ItemProperty "IIS:\Sites\$siteNaam" -Name ftpServer.security.ssl.serverCertStoreName -Value "My"

# Basisauthenticatie inschakelen en anonieme toegang uitschakelen
Set-ItemProperty "IIS:\Sites\$siteNaam" -Name ftpServer.security.authentication.anonymousAuthentication.enabled -Value $false
Set-ItemProperty "IIS:\Sites\$siteNaam" -Name ftpServer.security.authentication.basicAuthentication.enabled -Value $true

# Gebruikersisolatie en autorisatieregel instellen
Set-ItemProperty "IIS:\Sites\$siteNaam" -Name ftpServer.userIsolation.mode -Value "IsolateRootDirectoryOnly"
Add-WebConfiguration -Filter "/system.ftpServer/security/authorization" -PSPath "IIS:\" -Location $siteNaam `
    -Value @{ accessType = "Allow"; users = "ftpuser01"; permissions = "Read,Write" }
```

Configureer ten slotte de passieve datapoortrange op serverniveau, herstart de FTP-service (`ftpsvc`) en maak firewallregels aan voor poort 21 en de passieve poortrange.

```powershell change admin
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.ftpServer/firewallSupport" -Name "lowDataChannelPort" -Value 50000
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.ftpServer/firewallSupport" -Name "highDataChannelPort" -Value 50100

New-NetFirewallRule -DisplayName "IIS FTPS Control (TCP 21)" -Direction Inbound -Protocol TCP -LocalPort 21 -Action Allow
New-NetFirewallRule -DisplayName "IIS FTPS Passive (TCP 50000-50100)" -Direction Inbound -Protocol TCP -LocalPort 50000-50100 -Action Allow

Restart-Service -Name ftpsvc
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FTP01.contoso.local` toont de geconfigureerde SSL-instellingen, isolatiemodus en actieve luisterpoort van de FTPS-site.

```text output
PS C:\> Get-ItemProperty "IIS:\Sites\ContosoFTPS" -Name ftpServer.security.ssl |
>>   Select-Object controlChannelPolicy, dataChannelPolicy, serverCertStoreName

controlChannelPolicy dataChannelPolicy serverCertStoreName
-------------------- ----------------- -------------------
SslRequire           SslRequire        My

PS C:\> Get-ItemProperty "IIS:\Sites\ContosoFTPS" -Name ftpServer.userIsolation | Select-Object mode

mode
----
IsolateRootDirectoryOnly

PS C:\> Get-NetTCPConnection -LocalPort 21 -State Listen | Select-Object LocalAddress, LocalPort, State

LocalAddress LocalPort State
------------ --------- -----
0.0.0.0             21 Listen
```

## Veelvoorkomende fouten

- **`530 User cannot log in, home directory inaccessible`:** De mapnaam onder `LocalUser\<gebruiker>` (of `<domein>\<gebruiker>`) komt niet exact overeen met de loginnaam, of de gebruiker mist NTFS-rechten op die map.
- **Verbinding lukt, maar maplijst blijft hangen (time-out):** De passieve poorten (`50000-50100`) zijn niet doorgelaten in Windows Defender Firewall of de externe firewall, of bij NAT ontbreekt het externe IP-adres in `ftpServer.firewallSupport.externalIp4Address`.
- **Verouderde FTP-client weigert verbinding:** Bij `SslRequire` moet de client expliciete FTPS (`AUTH TLS` op poort 21) gebruiken; onversleutelde FTP-clients worden direct afgewezen met foutcode `534`.
- **Vergeten `ftpsvc` te herstarten na aanpassen passieve poorten:** Wijzigingen in `firewallSupport` op serverniveau worden pas actief nadat de Microsoft FTP Service (`ftpsvc`) opnieuw is gestart.

## Controle achteraf

Controleer de status van de FTP-service, de sitebindingen, de SSL-policies en de aangemaakte firewallregels.

```powershell safe
Get-Service -Name ftpsvc
Get-ItemProperty "IIS:\Sites\ContosoFTPS" -Name ftpServer.security.ssl |
    Select-Object controlChannelPolicy, dataChannelPolicy, serverCertHash
Get-NetFirewallRule -DisplayName "IIS FTPS*" | Select-Object DisplayName, Enabled, Action
```

Verifieer dat `ftpsvc` de status `Running` heeft, beide SSL-policies op `SslRequire` staan en test het aanmelden met een FTPS-client (expliciete TLS over poort 21) om te controleren dat de gebruiker uitsluitend de eigen thuismap ziet en kan uploaden.
---
id: wsrv-iis-dynamic-ip-restrictions
title: IIS Dynamic IP Restrictions configureren tegen brute-force en HTTP-floods
category: windows-server
subcategory: IIS & Webhosting
description: Beperk gelijktijdige verbindingen en aanvraagfrequenties per client-IP met IIS Dynamic IP Restrictions om webapplicaties te beschermen tegen misbruik.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, IIS, Beveiliging]
tags: [iis, dynamic ip restrictions, ip security, brute-force, rate limiting, ddos, http 403, webadministration, hardening, proxy mode]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-iis-request-filtering-headers, windows-server-iis-arr-reverse-proxy, windows-server-iis-logbestanden-rotatie-analyse]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Webapplicaties en inlogpagina's op IIS krijgen regelmatig te maken met geautomatiseerde brute-force-pogingen, scrapers en kleinschalige HTTP-floods. Met de ingebouwde module Dynamic IP Restrictions (`Web-IP-Security`) blokkeert IIS tijdelijk client-IP-adressen die te veel gelijktijdige verzoeken of te veel verzoeken binnen een kort tijdsinterval versturen.

Om te voorkomen dat legitieme gebruikers achter een gedeeld kantoor-IP of reverse proxy direct worden geblokkeerd, ondersteunt de module zowel een `enableLoggingOnlyMode` (eerst observeren zonder blokkeren) als `enableProxyMode` (het echte client-IP uitlezen uit de `X-Forwarded-For`-header).

| Instelling | Voorbeeldwaarde | Betekenis |
| --- | --- | --- |
| `denyByConcurrentRequests.maxConcurrentRequests` | `20` | Maximaal aantal gelijktijdige aanvragen per IP-adres |
| `denyByRequestRate.maxRequests` | `60` | Maximaal aantal aanvragen binnen het ingestelde interval |
| `denyByRequestRate.requestIntervalInMilliseconds` | `5000` | Tijdsvenster in milliseconden (hier: 5 seconden) |
| `denyAction` | `Forbidden` / `AbortRequest` | Actie bij overschrijding (403.501/403.502 of verbinding verbreken) |
| `enableLoggingOnlyMode` | `True` (test) / `False` (actief) | Logt overtredingen zonder verzoeken daadwerkelijk te blokkeren |

## Stappenplan

Installeer eerst de IIS-rolfunctie `Web-IP-Security` als deze nog niet aanwezig is.

```powershell change admin
Install-WindowsFeature -Name Web-IP-Security
Import-Module WebAdministration
```

Configureer vervolgens Dynamic IP Restrictions op de gewenste website (hier `ContosoPortal`). Begin in `enableLoggingOnlyMode = $true` om de drempelwaarden veilig aan de praktijk te toetsen, en schakel daarna over op daadwerkelijk blokkeren.

```powershell change admin
$sitePad = "IIS:\Sites\ContosoPortal"

# Limiet op gelijktijdige aanvragen per IP
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity/denyByConcurrentRequests" `
    -Name "enabled" -Value $true
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity/denyByConcurrentRequests" `
    -Name "maxConcurrentRequests" -Value 20

# Limiet op aanvraagfrequentie (max 60 verzoeken per 5000 ms)
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity/denyByRequestRate" `
    -Name "enabled" -Value $true
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity/denyByRequestRate" `
    -Name "maxRequests" -Value 60
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity/denyByRequestRate" `
    -Name "requestIntervalInMilliseconds" -Value 5000

# Actie bij overschrijding en eerst in logging-only modus testen
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity" `
    -Name "denyAction" -Value "Forbidden"
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity" `
    -Name "enableLoggingOnlyMode" -Value $true
```

Voeg eventueel een vertrouwd beheer- of monitoring-IP toe aan de statische uitzonderingslijst (`ipSecurity`), zodat health checks nooit geblokkeerd raken, en zet `enableLoggingOnlyMode` op `$false` zodra de drempelwaarden zijn gevalideerd.

```powershell change admin
$sitePad = "IIS:\Sites\ContosoPortal"

Add-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/ipSecurity" `
    -Name "." `
    -Value @{ ipAddress = "10.20.30.15"; allowed = $true }

# Pas uitvoeren nadat loganalyse bevestigt dat legitiem verkeer niet geraakt wordt
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/dynamicIpSecurity" `
    -Name "enableLoggingOnlyMode" -Value $false
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` toont de actieve Dynamic IP Restrictions-configuratie voor `ContosoPortal`.

```text output
PS C:\> Get-WebConfiguration -PSPath "IIS:\Sites\ContosoPortal" -Filter "system.webServer/security/dynamicIpSecurity" |
>>   Select-Object denyAction, enableLoggingOnlyMode, enableProxyMode

denyAction enableLoggingOnlyMode enableProxyMode
---------- --------------------- ---------------
Forbidden                  False           False

PS C:\> Get-WebConfiguration -PSPath "IIS:\Sites\ContosoPortal" -Filter "system.webServer/security/dynamicIpSecurity/denyByRequestRate" |
>>   Select-Object enabled, maxRequests, requestIntervalInMilliseconds

enabled maxRequests requestIntervalInMilliseconds
------- ----------- -------------------------------
   True          60                            5000
```

## Veelvoorkomende fouten

- **Reverse proxy geblokkeerd bij ontbrekende `enableProxyMode`:** Als IIS achter ARR, een load balancer of een WAF staat en `enableProxyMode` staat op `False`, ziet IIS alleen het IP van de proxy en blokkeert het al het verkeer tegelijk.
- **Te lage limiet voor Single Page Applications (SPA's):** Moderne webpagina's laden vaak tientallen JS-, CSS- en API-verzoeken tegelijk; een te lage `maxConcurrentRequests` of `maxRequests` blokkeert normale bezoekers met HTTP `403.501` of `403.502`.
- **Geen uitzondering voor monitoring of kantoor-NAT:** Zonder whitelisting in `ipSecurity` kunnen interne kwetsbaarheidsscanners of tientallen medewerkers achter één NAT-adres onbedoeld tegen de limiet aanlopen.
- **Spoofing van `X-Forwarded-For` bij directe blootstelling:** Schakel `enableProxyMode` alleen in wanneer verkeer uitsluitend via een vertrouwde proxy binnenkomt die de `X-Forwarded-For`-header overschrijft.

## Controle achteraf

Controleer de actieve instellingen en zoek in de IIS-logbestanden naar substatuscodes `501` (te veel gelijktijdige aanvragen) en `502` (te hoge aanvraagfrequentie).

```powershell safe
Import-Module WebAdministration
Get-WebConfiguration -PSPath "IIS:\Sites\ContosoPortal" -Filter "system.webServer/security/dynamicIpSecurity/*"

Select-String -Path "C:\inetpub\logs\LogFiles\W3SVC*\u_ex*.log" -Pattern " 403 50[12] " |
    Select-Object -Last 10
```

Controleer of de juiste drempelwaarden actief zijn en of alleen verdachte client-IP's een `403 501` of `403 502` terugkrijgen in de IIS-toegangslogs.
---
id: wsrv-iis-compression-static-dynamic
title: IIS statische en dynamische HTTP-compressie (Gzip/Brotli) afstemmen
category: windows-server
subcategory: IIS & Webhosting
description: Optimaliseer bandbreedte en laadtijden in IIS door statische en dynamische compressie, MIME-types en CPU-drempels gericht af te stemmen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, IIS, HTTP, Performance]
tags: [iis, compressie, gzip, brotli, httpCompression, urlCompression, mime-types, performance, bandbreedte, caching]
wp: [B1-K2-W1, P2-K1-W2]
related: [windows-server-iis-request-filtering-headers, windows-server-iis-arr-reverse-proxy, wsrv-iis-http2-http3-quic-controleren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met HTTP-compressie verkleint IIS tekstgebaseerde antwoorden zoals HTML, CSS, JavaScript en JSON voordat ze over het netwerk worden verzonden. Statische compressie comprimeert vaste bestanden één keer en bewaart het resultaat op schijf, terwijl dynamische compressie API- en applicatie-antwoorden on-the-fly comprimeert op het moment van de aanvraag.

Standaard levert IIS `gzip.dll` mee (Gzip en Deflate). Voor moderne browsers kun je optioneel de Microsoft IIS Compression-extensie met Brotli (`iisbrotli.dll`) toevoegen voor nog kleinere payloads. Omdat dynamische compressie CPU-tijd kost, biedt IIS CPU-drempelwaarden waarmee compressie automatisch tijdelijk pauzeert bij hoge processorbelasting.

| Instelling | Sectie | Aanbevolen gebruik |
| --- | --- | --- |
| `doStaticCompression` | `urlCompression` | `True` — lage CPU-kosten, grote winst door schijfcache |
| `doDynamicCompression` | `urlCompression` | `True` voor JSON/HTML-API's, monitor CPU-gebruik |
| `dynamicCompressionDisableCpuUsage` | `httpCompression` | Bijv. `85` (%) — schakelt dynamische compressie tijdelijk uit bij piekbelasting |
| `dynamicCompressionEnableCpuUsage` | `httpCompression` | Bijv. `60` (%) — hervat compressie zodra CPU-belasting daalt |
| `minFileSizeForComp` | `httpCompression` | Bijv. `2700` bytes — voorkomt overhead op zeer kleine bestanden |

## Stappenplan

Installeer beide IIS-compressiefuncties (`Web-Stat-Compression` en `Web-Dyn-Compression`) en bekijk de huidige compressie-instellingen.

```powershell change admin
Install-WindowsFeature -Name Web-Stat-Compression, Web-Dyn-Compression
Import-Module WebAdministration
```

```powershell safe
Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.webServer/httpCompression" -Name "*" |
    Select-Object directory, minFileSizeForComp, dynamicCompressionDisableCpuUsage, dynamicCompressionEnableCpuUsage
```

Voeg ontbrekende moderne MIME-types zoals `application/json` en `application/json; charset=utf-8` toe aan `dynamicTypes` en stem de CPU-drempelwaarden en minimale bestandsgrootte af.

```powershell change admin
$psPath = "MACHINE/WEBROOT/APPHOST"

# JSON-antwoorden opnemen in dynamische compressie
Add-WebConfigurationProperty -PSPath $psPath `
    -Filter "system.webServer/httpCompression/dynamicTypes" `
    -Name "." `
    -Value @{ mimeType = "application/json"; enabled = $true }

Add-WebConfigurationProperty -PSPath $psPath `
    -Filter "system.webServer/httpCompression/dynamicTypes" `
    -Name "." `
    -Value @{ mimeType = "application/json; charset=utf-8"; enabled = $true }

# CPU-drempels en minimale bestandsgrootte afstemmen
Set-WebConfigurationProperty -PSPath $psPath -Filter "system.webServer/httpCompression" -Name "minFileSizeForComp" -Value 2700
Set-WebConfigurationProperty -PSPath $psPath -Filter "system.webServer/httpCompression" -Name "dynamicCompressionDisableCpuUsage" -Value 85
Set-WebConfigurationProperty -PSPath $psPath -Filter "system.webServer/httpCompression" -Name "dynamicCompressionEnableCpuUsage" -Value 60

# Statische en dynamische compressie activeren op siteniveau
Set-WebConfigurationProperty -PSPath "IIS:\Sites\ContosoPortal" `
    -Filter "system.webServer/urlCompression" -Name "doStaticCompression" -Value $true
Set-WebConfigurationProperty -PSPath "IIS:\Sites\ContosoPortal" `
    -Filter "system.webServer/urlCompression" -Name "doDynamicCompression" -Value $true
```

## Voorbeeld

Onderstaande uitvoer toont de geconfigureerde compressieschema's op `SRV-WEB01.contoso.local` en een controle met `curl.exe` waarbij de server een gecomprimeerd antwoord met `Content-Encoding: gzip` (of `br` indien Brotli is geïnstalleerd) terugstuurt.

```text output
PS C:\> Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" -Filter "system.webServer/httpCompression/scheme" -Name "." |
>>   Select-Object name, dll, staticCompressionLevel, dynamicCompressionLevel

name dll                                    staticCompressionLevel dynamicCompressionLevel
---- ---                                    ---------------------- -----------------------
gzip %Windir%\system32\inetsrv\gzip.dll                          7                       4

PS C:\> curl.exe -s -I -H "Accept-Encoding: br, gzip" https://portal.contoso.nl/api/status
HTTP/2 200
content-type: application/json; charset=utf-8
content-encoding: gzip
vary: Accept-Encoding
server: Microsoft-IIS/10.0
```

## Veelvoorkomende fouten

- **`application/json; charset=utf-8` ontbreekt in `dynamicTypes`:** IIS vergelijkt het MIME-type exact; wanneer een API een `charset=utf-8`-parameter meestuurt, comprimeert IIS het antwoord niet als alleen `application/json` is geregistreerd.
- **Al gecomprimeerde bestanden opnieuw comprimeren:** Voeg geen `.jpg`, `.png`, `.zip`, `.woff2` of `.pdf` toe aan `staticTypes`; dat kost onnodig CPU-tijd en kan bestanden zelfs iets groter maken.
- **Brotli niet beschikbaar zonder aparte module:** Windows Server bevat standaard alleen `gzip.dll`. Wil je Brotli (`br`) ondersteunen, installeer dan de officiële Microsoft IIS Compression-extensie en plaats het `br`-schema vóór `gzip` in `httpCompression/scheme`.
- **Bestand wordt niet gecomprimeerd bij eerste opvraging:** Voor statische bestanden comprimeert IIS pas zodra een bestand binnen het `frequentHitTimePeriod`-venster vaak genoeg is opgevraagd (`frequentHitThreshold`, standaard 2 keer binnen 10 seconden).

## Controle achteraf

Controleer de ingeschakelde compressieschema's, MIME-types en de daadwerkelijke `Content-Encoding`-header op een live endpoint.

```powershell safe
Import-Module WebAdministration
Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.webServer/httpCompression/dynamicTypes" -Name "." |
    Where-Object { $_.enabled -eq $true } |
    Select-Object mimeType, enabled

$resp = Invoke-WebRequest -Uri "https://portal.contoso.nl/" -Headers @{ "Accept-Encoding" = "br, gzip" } -UseBasicParsing
$resp.Headers["Content-Encoding"]
$resp.Headers["Vary"]
```

Controleer dat `Content-Encoding` de waarde `gzip` of `br` bevat en dat de header `Vary: Accept-Encoding` aanwezig is zodat proxy's en CDN's gecomprimeerde en ongecomprimeerde versies gescheiden cachen.
---
id: wsrv-iis-windows-authentication-kerberos
title: IIS Windows Authentication met Kerberos en Extended Protection configureren
category: windows-server
subcategory: IIS & Webhosting
description: Configureer Single Sign-On in IIS met Kerberos, de juiste Service Principal Name (SPN) en Extended Protection for Authentication tegen relay-aanvallen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, IIS, Active Directory, Kerberos]
tags: [iis, windows authentication, kerberos, spn, setspn, extended protection, negotiate, ntlm, sso, gmsa]
wp: [B1-K2-W1, P2-K1-W2]
related: [ad-spn-setspn-beheer, ad-gmsa-gebruik-beheren, wsrv-iis-application-pool-recycling-identiteit]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor interne webapplicaties biedt Windows Authentication in IIS naadloze Single Sign-On (SSO) zonder extra wachtwoordprompt. Zonder juiste configuratie valt IIS echter vaak stilzwijgend terug op het oudere en minder veilige NTLM-protocol in plaats van Kerberos.

Voor betrouwbare Kerberos-authenticatie moet een geldige Service Principal Name (`HTTP/<hostnaam>`) zijn geregistreerd op het account waaronder de Application Pool draait (bij voorkeur een gMSA), moet `useAppPoolCredentials` zijn ingeschakeld bij een aangepaste pool-identiteit en verhoog je de beveiliging tegen credential-relay-aanvallen met Extended Protection for Authentication (`tokenChecking = Require` over HTTPS).

| Instelling | Aanbevolen waarde | Functie |
| --- | --- | --- |
| `providers` | `Negotiate` bovenaan (vóór `NTLM`) | Probeert eerst Kerberos voordat eventueel NTLM volgt |
| `useKernelMode` | `True` | Verbetert prestaties en gebruikt `HTTP.sys` voor ticketverwerking |
| `useAppPoolCredentials` | `True` (bij gMSA/serviceaccount) | Laat `HTTP.sys` het app-pool-account gebruiken voor Kerberos-decryptie |
| `extendedProtection.tokenChecking` | `Require` (bij HTTPS) / `Allow` (migratie) | Koppelt authenticatietoken aan het TLS-kanaal (Channel Binding) |

## Stappenplan

Installeer de rolfunctie `Web-Windows-Auth` en registreer de benodigde `HTTP`-SPN op het gMSA-account van de Application Pool (voer `setspn` uit met domeinbeheerrechten). Met `-S` controleert `setspn` eerst op duplicaten.

```powershell change admin
Install-WindowsFeature -Name Web-Windows-Auth
Import-Module WebAdministration
```

```cmd admin
setspn -S HTTP/intranet.contoso.local CONTOSO\gMSA-WebApp$
setspn -S HTTP/intranet CONTOSO\gMSA-WebApp$
```

Schakel Anonymous Authentication uit op de website, activeer Windows Authentication met Kernel-mode en `useAppPoolCredentials`, zet `Negotiate` als eerste provider en schakel Extended Protection in.

```powershell change admin
$sitePad = "IIS:\Sites\ContosoIntranet"

# Anonieme toegang uitschakelen en Windows Authentication inschakelen
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/authentication/anonymousAuthentication" `
    -Name "enabled" -Value $false

Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/authentication/windowsAuthentication" `
    -Name "enabled" -Value $true

Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/authentication/windowsAuthentication" `
    -Name "useKernelMode" -Value $true

Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/authentication/windowsAuthentication" `
    -Name "useAppPoolCredentials" -Value $true

# Extended Protection op Require zetten (vereist HTTPS zonder TLS-offloading zonder proxy-vlag)
Set-WebConfigurationProperty -PSPath $sitePad `
    -Filter "system.webServer/security/authentication/windowsAuthentication/extendedProtection" `
    -Name "tokenChecking" -Value "Require"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` en een domeinclient toont de geregistreerde SPN, de IIS-authenticatie-instellingen en het uitgegeven Kerberos-serviceticket.

```text output
C:\> setspn -L CONTOSO\gMSA-WebApp$
Registered ServicePrincipalNames for CN=gMSA-WebApp,CN=Managed Service Accounts,DC=contoso,DC=local:
        HTTP/intranet.contoso.local
        HTTP/intranet

PS C:\> Get-WebConfiguration -PSPath "IIS:\Sites\ContosoIntranet" -Filter "system.webServer/security/authentication/windowsAuthentication" |
>>   Select-Object enabled, useKernelMode, useAppPoolCredentials

enabled useKernelMode useAppPoolCredentials
------- ------------- ---------------------
   True          True                  True

C:\> klist | findstr /i "HTTP/intranet"
        Server: HTTP/intranet.contoso.local @ CONTOSO.LOCAL
        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA1-96
```

## Veelvoorkomende fouten

- **Dubbele SPN in Active Directory:** Als `HTTP/intranet.contoso.local` op zowel het computeraccount als een serviceaccount staat, mislukt Kerberos en valt de browser terug op NTLM of een oneindige 401-prompt. Spoor duplicaten op met `setspn -X`.
- **`useAppPoolCredentials` vergeten bij Kernel-mode + custom account:** Wanneer `useKernelMode` op `True` staat maar `useAppPoolCredentials` op `False`, probeert `HTTP.sys` het ticket te ontsleutelen met het machineaccount in plaats van de gMSA, wat een `401.1` oplevert.
- **Browser blijft om wachtwoord vragen:** De URL `https://intranet.contoso.local` staat niet in de *Local Intranet*-zone van de client (via GPO *Site to Zone Assignment List*), waardoor Edge/Chrome geen automatisch Kerberos-ticket meestuurt.
- **Fout `401.2` na inschakelen Extended Protection achter SSL-offloading:** Als een load balancer TLS beëindigt en HTTP naar IIS doorstuurt, faalt Channel Binding bij `tokenChecking = Require`. Gebruik dan end-to-end TLS of stel `extendedProtection.flags` op `Proxy` in.

## Controle achteraf

Controleer de SPN-registratie, de providervolgorde en de Extended Protection-instelling op de webserver.

```powershell safe
Import-Module WebAdministration
Get-WebConfigurationProperty -PSPath "IIS:\Sites\ContosoIntranet" `
    -Filter "system.webServer/security/authentication/windowsAuthentication/providers" -Name "." |
    Select-Object value

Get-WebConfiguration -PSPath "IIS:\Sites\ContosoIntranet" `
    -Filter "system.webServer/security/authentication/windowsAuthentication/extendedProtection" |
    Select-Object tokenChecking, flags
```

```cmd safe
setspn -Q HTTP/intranet.contoso.local
```

Verifieer dat `Negotiate` als eerste provider staat, `setspn -Q` exact één object teruggeeft en open de site vanaf een domeinwerkstation; controleer met `klist` op het werkstation dat een `HTTP/intranet.contoso.local`-ticket aanwezig is.
---
id: wsrv-iis-backup-restore-appcmd
title: IIS-configuratie back-uppen, vergelijken en herstellen met appcmd en PowerShell
category: windows-server
subcategory: IIS & Webhosting
description: Maak momentopnamen van de IIS-configuratie, vergelijk wijzigingen in applicationHost.config en zet een werkende staat snel terug met appcmd of PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, IIS, appcmd]
tags: [iis, backup, restore, appcmd, backup-webconfiguration, applicationhost.config, configuration history, rollback, wijzigingsbeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [wsrv-iis-shared-configuration-webfarm, iis-app-pool-diagnose, windows-server-iis-url-rewrite-http-naar-https]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vóór elke grote wijziging aan IIS-bindingen, URL Rewrite-regels, authenticatie of Application Pools is een snelle rollback-optie essentieel. Zowel `appcmd.exe` als de PowerShell-module `WebAdministration` maken binnen enkele seconden een volledige kopie van de configuratiebestanden (`applicationHost.config`, `administration.config`, `redirection.config` en het schema) in `C:\Windows\System32\inetsrv\backup`.

Daarnaast houdt de ingebouwde IIS Configuration History-service (`C:\inetpub\history`) automatisch snapshots bij zodra `applicationHost.config` wordt gewijzigd. Door handmatige back-ups te combineren met een bestandsvergelijking zie je exact welke XML-regels zijn aangepast voordat je een wijziging terugdraait.

| Actie | PowerShell (`WebAdministration`) | CLI (`appcmd.exe`) |
| --- | --- | --- |
| Back-up maken | `Backup-WebConfiguration -Name "<naam>"` | `appcmd add backup "<naam>"` |
| Back-ups tonen | `Get-WebConfigurationBackup` | `appcmd list backup` |
| Back-up herstellen | `Restore-WebConfiguration -Name "<naam>"` | `appcmd restore backup "<naam>"` |
| Back-up verwijderen | `Remove-WebConfigurationBackup -Name "<naam>"` | `appcmd delete backup "<naam>"` |

## Stappenplan

Bekijk eerst welke back-ups al bestaan en maak vóór je wijziging een nieuwe, duidelijk benoemde back-up aan.

```powershell safe
Import-Module WebAdministration
Get-WebConfigurationBackup | Select-Object Name, CreationDate
```

```powershell change admin
$backupNaam = "Voor-URLRewrite-20261209"
Backup-WebConfiguration -Name $backupNaam
```

Wil je hetzelfde uitvoeren vanuit Command Prompt of een batchscript, gebruik dan `appcmd.exe` uit `%windir%\System32\inetsrv`.

```cmd admin
%windir%\System32\inetsrv\appcmd.exe add backup "Voor-URLRewrite-20261209"
%windir%\System32\inetsrv\appcmd.exe list backup
```

Vergelijk na een wijziging de actuele `applicationHost.config` met de gemaakte back-up om precies te zien welke regels zijn toegevoegd of gewijzigd.

```powershell safe
$actueel = Get-Content -Path "C:\Windows\System32\inetsrv\config\applicationHost.config"
$backup  = Get-Content -Path "C:\Windows\System32\inetsrv\backup\Voor-URLRewrite-20261209\applicationHost.config"

Compare-Object -ReferenceObject $backup -DifferenceObject $actueel |
    Select-Object SideIndicator, InputObject
```

Wanneer een wijziging problemen veroorzaakt, zet je de vorige configuratie direct terug. Let op: bij het herstellen stopt en herstart IIS tijdelijk configuratiecomponenten, waardoor actieve verzoeken kort onderbroken kunnen worden.

```powershell danger admin
Restore-WebConfiguration -Name "Voor-URLRewrite-20261209"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` toont het aanmaken, opvragen en vergelijken van een IIS-configuratieback-up.

```text output
PS C:\> Backup-WebConfiguration -Name "Voor-URLRewrite-20261209"

Name                    CreationDate
----                    ------------
Voor-URLRewrite-20261209 9-12-2026 14:22:08

PS C:\> Compare-Object -ReferenceObject $backup -DifferenceObject $actueel

SideIndicator InputObject
------------- -----------
=>                    <rule name="ForceHTTPS" stopProcessing="true">
=>                        <match url="(.*)" />
=>                        <action type="Redirect" url="https://{HTTP_HOST}/{R:1}" redirectType="Permanent" />
=>                    </rule>
```

## Veelvoorkomende fouten

- **Verwachten dat websitebestanden en certificaten ook worden geback-upt:** `Backup-WebConfiguration` en `appcmd` slaan uitsluitend IIS-configuratiebestanden op, niet de map `C:\inetpub\wwwroot`, databases of privésleutels uit de certificaatopslag.
- **Herstellen terwijl Shared Configuration actief is:** Wanneer Shared Configuration aan staat, werkt `Restore-WebConfiguration` op de lokale bestanden en kan de herstelactie mislukken of niet doorwerken op de centrale share. Schakel Shared Configuration eerst uit of maak een kopie van de bestanden op de SMB-share zelf.
- **Vergeten oude back-ups op te ruimen of extern te bewaren:** Lokale back-ups in `C:\Windows\System32\inetsrv\backup` gaan verloren bij een servercrash. Kopieer belangrijke configuratieback-ups mee in de reguliere serverback-up.
- **Herstellen naar een andere server zonder encryptiesleutels:** Een `applicationHost.config`-back-up bevat versleutelde wachtwoorden die gekoppeld zijn aan de lokale `iisConfigurationKey`; overzetten naar een andere server werkt alleen als die sleutels ook zijn gemigreerd.

## Controle achteraf

Controleer na het herstellen of de IIS-services draaien en alle websites en Application Pools weer de status `Started` hebben.

```powershell safe
Import-Module WebAdministration
Get-Service -Name WAS, W3SVC | Select-Object Name, Status
Get-WebAppPoolState | Select-Object Name, Value
Get-Website | Select-Object Name, State
```

Controleer dat zowel `WAS` als `W3SVC` de status `Running` tonen en dat alle websites en Application Pools zonder fouten gestart zijn.
---
id: wsrv-iis-http2-http3-quic-controleren
title: HTTP/2 en HTTP/3 (QUIC) in IIS controleren en voorwaarden verifiëren
category: windows-server
subcategory: IIS & Webhosting
description: Verifieer of IIS-websites HTTP/2 en HTTP/3 over QUIC ondersteunen en spoor oorzaken op wanneer verbindingen terugvallen naar HTTP/1.1.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, IIS, TLS, QUIC, HTTP/3]
tags: [iis, http2, http3, quic, tls 1.3, cipher suites, udp 443, alt-svc, netsh, troubleshooting]
wp: [B1-K2-W2, P2-K2-W1]
related: [iis-https-binding-certificaat-sni-controleren, wsrv-iis-compression-static-dynamic, windows-server-iis-url-rewrite-http-naar-https]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server 2022 en 2025 ondersteunen in IIS standaard HTTP/2 en (met de juiste configuratie) HTTP/3 over QUIC via `HTTP.sys` en `MsQuic`. Toch vallen IIS-sites in de praktijk regelmatig terug op HTTP/1.1 door strengere protocolvoorwaarden, zoals ongeschikte TLS-ciphers, ingeschakelde Windows Authentication (NTLM/Kerberos) of een geblokkeerde UDP-poort 443.

Met een gestructureerde controle op registerinstellingen, TLS 1.3-ciphers, SSL-bindingen en firewallregels stel je snel vast of de server aan alle voorwaarden voor HTTP/2 en HTTP/3 voldoet en welk protocol clients daadwerkelijk onderhandelen.

| Protocol | Transport & Poort | Belangrijkste voorwaarden in IIS | Bekende reden voor terugval |
| --- | --- | --- | --- |
| HTTP/2 | TCP 443 | TLS 1.2 of TLS 1.3 met moderne AEAD-ciphers (geen RC4/3DES/CBC) | Windows Authentication (NTLM/Negotiate), verouderde cipher suite, clientcertificaat-heronderhandeling |
| HTTP/3 | UDP 443 (QUIC) | TLS 1.3 vereist, `TLS_AES_128_GCM_SHA256` of `TLS_AES_256_GCM_SHA384`, `EnableHttp3 = 1`, UDP 443 open | UDP 443 geblokkeerd door firewall/LB, TLS 1.3 uitgeschakeld, `Alt-Svc` ontbreekt |

## Stappenplan

Controleer eerst in het register of HTTP/2 en HTTP/3 (en de `Alt-Svc`-header die browsers wijst op HTTP/3) zijn ingeschakeld onder `HTTP\Parameters`, en verifieer dat TLS 1.3 niet is uitgeschakeld.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\HTTP\Parameters" -ErrorAction SilentlyContinue |
    Select-Object EnableHttp2Tls, EnableHttp2Cleartext, EnableHttp3, EnableAltSvc

Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.3\Server" `
    -ErrorAction SilentlyContinue | Select-Object Enabled, DisabledByDefault
```

Controleer vervolgens of de vereiste TLS 1.3-cipher suites aanwezig zijn en of UDP-poort 443 in Windows Defender Firewall is geopend voor QUIC.

```powershell safe
Get-TlsCipherSuite -Name "TLS_AES" | Select-Object Name, Protocols
Get-NetFirewallRule -Enabled True -Direction Inbound |
    Get-NetFirewallPortFilter |
    Where-Object { $_.Protocol -eq "UDP" -and $_.LocalPort -eq "443" }
```

Wil je HTTP/3 en `Alt-Svc` activeren op Windows Server 2022/2025, stel dan de registerwaarden in, open UDP 443 en herstart de server zodat `HTTP.sys` de wijzigingen overneemt.

```powershell change admin
$httpParams = "HKLM:\SYSTEM\CurrentControlSet\Services\HTTP\Parameters"
New-ItemProperty -Path $httpParams -Name "EnableHttp3" -Value 1 -PropertyType DWord -Force | Out-Null
New-ItemProperty -Path $httpParams -Name "EnableAltSvc" -Value 1 -PropertyType DWord -Force | Out-Null

New-NetFirewallRule -DisplayName "IIS HTTP/3 QUIC (UDP 443)" `
    -Direction Inbound -Protocol UDP -LocalPort 443 -Action Allow
```

Controleer met `netsh http show sslcert` of op de SSL-binding niet per ongeluk `Disable HTTP2` of `Disable QUIC` is ingesteld.

```cmd safe
netsh http show sslcert hostnameport=portal.contoso.nl:443
```

## Voorbeeld

Onderstaande uitvoer op `SRV-WEB01.contoso.local` toont de TLS 1.3-ciphers, de `Alt-Svc`-header over HTTP/2 en een actieve QUIC-binding.

```text output
PS C:\> Get-TlsCipherSuite -Name "TLS_AES" | Select-Object Name

Name
----
TLS_AES_256_GCM_SHA384
TLS_AES_128_GCM_SHA256

PS C:\> curl.exe -s -I --http2 https://portal.contoso.nl/
HTTP/2 200
content-type: text/html
alt-svc: h3=":443"; ma=86400; persist=1
server: Microsoft-IIS/10.0

C:\> netsh http show sslcert hostnameport=portal.contoso.nl:443 | findstr /i "Disable"
    Disable HTTP2                : Not Set
    Disable QUIC                 : Not Set
    Disable TLS1.2               : Not Set
    Disable TLS1.3               : Not Set
```

## Veelvoorkomende fouten

- **Terugval naar HTTP/1.1 door Windows Authentication:** IIS schakelt automatisch terug naar HTTP/1.1 zodra een site NTLM of Negotiate (Kerberos) gebruikt, omdat die authenticatie op verbindingsniveau werkt en niet compatibel is met HTTP/2-multiplexing.
- **HTTP/3 werkt niet ondanks `EnableHttp3 = 1`:** Naast de Windows-firewall moet ook elke tussenliggende netwerkfirewall of load balancer **UDP 443** doorlaten; zonder UDP 443 blijven browsers op HTTP/2 draaien.
- **Vergeten te herstarten na registerwijziging:** `HTTP.sys` leest `EnableHttp3` en `EnableAltSvc` alleen bij het opstarten van de kerneldriver; alleen `iisreset` is niet voldoende, een herstart van de server is nodig.
- **Onvolledige TLS 1.3-ciphers na hardening:** Sommige oudere SSL-hardeningscripts (zoals oudere IIS Crypto-sjablonen) overschrijven de cipher-volgorde zonder `TLS_AES_128_GCM_SHA256` en `TLS_AES_256_GCM_SHA384`, waardoor TLS 1.3 en HTTP/3 niet kunnen onderhandelen.

## Controle achteraf

Test het onderhandelde protocol met `curl.exe` en controleer in PowerShell of `HTTP.sys` op zowel TCP 443 als UDP 443 luistert.

```powershell safe
Get-NetTCPConnection -LocalPort 443 -State Listen | Select-Object LocalAddress, LocalPort, State
Get-NetUDPEndpoint -LocalPort 443 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort
curl.exe -s -I --http2 https://portal.contoso.nl/ | Select-String -Pattern "^HTTP/|alt-svc:"
```

Verifieer dat de respons begint met `HTTP/2 200`, dat `alt-svc: h3=":443"` aanwezig is en dat er een actief `LocalPort 443` UDP-endpoint luistert voor QUIC-verkeer.
