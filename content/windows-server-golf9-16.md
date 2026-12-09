---
id: wsrv-powershell-dsc-lcm-pull-push
title: PowerShell DSC: Push-modus, LCM-instellingen en basisconfiguratie
category: windows-server
subcategory: PowerShell & Automatisering
description: Configureer de Local Configuration Manager (LCM) en pas een declaratieve Windows Server-basisconfiguratie toe met PowerShell Desired State Configuration (DSC) in Push-modus.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, DSC, WinRM]
tags: [dsc, desired state configuration, lcm, push-modus, mof, start-dscconfiguration, configuration drift, automatisering]
wp: [P2-K1-W1, P2-K1-W2]
related: [windows-server-rollen-installeren, winrm-enable-psremoting-troubleshooting, wsrv-powershell-winrm-https-certificaat]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PowerShell Desired State Configuration (DSC) maakt het mogelijk om de gewenste toestand van een Windows Server declaratief vast te leggen in plaats van met losse imperatieve scripts. De Local Configuration Manager (LCM) draait als engine op elke doelserver, leest gecompileerde `.mof`-bestanden in en bewaakt periodiek of de server nog aan de gewenste configuratie voldoet.

In de Push-modus stuurt de beheerder handmatig een configuratie naar een of meer servers via `Start-DscConfiguration`. In de Pull-modus haalt de LCM zelfstandig configuraties en modules op bij een centrale HTTP(S)- of SMB-pullserver. Voor kleinere omgevingen of het testen van nieuwe configuraties is Push-modus het snelste startpunt, waarbij de LCM-instelling `ConfigurationMode` bepaalt of configuratiedrift alleen wordt gerapporteerd of automatisch wordt gecorrigeerd.

| LCM-instelling | Waarde | Effect op de doelserver |
| --- | --- | --- |
| `RefreshMode` | `Push` / `Pull` | Bepaalt of beheerder pusht of server zelf ophaalt |
| `ConfigurationMode` | `ApplyOnly` | Past configuratie eenmalig toe, geen driftcontrole |
| `ConfigurationMode` | `ApplyAndMonitor` | Past toe en logt afwijkingen in Event Log |
| `ConfigurationMode` | `ApplyAndAutoCorrect` | Past toe en herstelt afwijkingen automatisch |
| `ConfigurationModeFrequencyMins` | `15` (standaard) | Interval in minuten tussen driftcontroles |
| `RebootNodeIfNeeded` | `$true` / `$false` | Herstart server automatisch als een resource dat vereist |

## Stappenplan

Controleer eerst de huidige LCM-instellingen en beschikbare DSC-resources op de server.

```powershell safe
Get-DscLocalConfigurationManager | Select-Object RefreshMode, ConfigurationMode, ConfigurationModeFrequencyMins, RebootNodeIfNeeded
Get-DscResource -Module PSDesiredStateConfiguration | Select-Object Name, ImplementedAs, Version
```

Configureer vervolgens de LCM met een `[DscLocalConfigurationManager()]`-blok zodat de server in Push-modus draait en configuratiedrift automatisch herstelt. Compileer het metaconfiguratiebestand en pas het toe met `Set-DscLocalConfigurationManager`.

```powershell change admin
[DscLocalConfigurationManager()]
Configuration LcmPushBasis {
    Node "SRV-WEB01" {
        Settings {
            RefreshMode                    = "Push"
            ConfigurationMode              = "ApplyAndAutoCorrect"
            ConfigurationModeFrequencyMins = 30
            RebootNodeIfNeeded             = $false
        }
    }
}

$outputPad = "C:\DSC\LcmConfig"
LcmPushBasis -OutputPath $outputPad
Set-DscLocalConfigurationManager -Path $outputPad -Verbose
```

Definieer daarna een declaratieve basisconfiguratie die de IIS-webserverrol installeert, een configuratiemap aanmaakt en de `W3SVC`-service draaiende houdt. Compileer naar `.mof` en push de configuratie.

```powershell change admin
Configuration BasisWebServer {
    Import-DscResource -ModuleName PSDesiredStateConfiguration

    Node "SRV-WEB01" {
        WindowsFeature WebServer {
            Ensure = "Present"
            Name   = "Web-Server"
        }

        File AppMap {
            Ensure          = "Present"
            Type            = "Directory"
            DestinationPath = "C:\Apps\WebRoot"
        }

        Service IisService {
            Name        = "W3SVC"
            State       = "Running"
            StartupType = "Automatic"
            DependsOn   = "[WindowsFeature]WebServer"
        }
    }
}

$cfgPad = "C:\DSC\BasisWebServer"
BasisWebServer -OutputPath $cfgPad
Start-DscConfiguration -Path $cfgPad -Wait -Verbose
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-WEB01.contoso.local` toont het compileren en toepassen van de DSC-configuratie en het controleren van de compliance-status.

```text output
PS C:\> BasisWebServer -OutputPath "C:\DSC\BasisWebServer"

    Directory: C:\DSC\BasisWebServer

Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
-a----         9-12-2026     10:12           2418 SRV-WEB01.mof

PS C:\> Start-DscConfiguration -Path "C:\DSC\BasisWebServer" -Wait -Verbose
VERBOSE: Perform operation 'Invoke CimMethod' with following parameters, ''methodName' = SendConfigurationApply...'
VERBOSE: [SRV-WEB01]: LCM:  [ Start  Set      ]
VERBOSE: [SRV-WEB01]: LCM:  [ Start  Resource ]  [[WindowsFeature]WebServer]
VERBOSE: [SRV-WEB01]: LCM:  [ End    Set      ]  [[WindowsFeature]WebServer]  in 18.4210 seconds.
VERBOSE: [SRV-WEB01]: LCM:  [ Start  Resource ]  [[File]AppMap]
VERBOSE: [SRV-WEB01]: LCM:  [ End    Set      ]  [[File]AppMap]  in 0.0150 seconds.
VERBOSE: [SRV-WEB01]: LCM:  [ Start  Resource ]  [[Service]IisService]
VERBOSE: [SRV-WEB01]: LCM:  [ End    Set      ]  [[Service]IisService]  in 0.1420 seconds.
VERBOSE: [SRV-WEB01]: LCM:  [ End    Set      ]
VERBOSE: Operation 'Invoke CimMethod' complete.
```

## Veelvoorkomende fouten

- **WinRM niet geconfigureerd of geblokkeerd:** `Start-DscConfiguration` gebruikt CIM over WinRM (poort 5985/5986). Als WinRM niet actief is, faalt de push direct met een WS-Management-fout. Activeer WinRM eerst met `Enable-PSRemoting -Force`.
- **Verkeerde computernaam in `Node`:** De naam achter `Node` bepaalt de naam van het `.mof`-bestand (`SRV-WEB01.mof`). Als deze niet overeenkomt met de doelserver, slaat `Start-DscConfiguration` de server over of gebruikt een onjuiste doelhost.
- **Ontbrekende DSC-module op de doelserver:** Externe DSC-modules uit de PowerShell Gallery moeten ook op de doelserver aanwezig zijn in `C:\Program Files\WindowsPowerShell\Modules`, anders kan de LCM de `.mof` niet verwerken.
- **Actieve DSC-taak blokkeert nieuwe push:** Als een eerdere run vastloopt, weigert de LCM een nieuwe configuratie. Controleer de status met `Get-DscConfigurationStatus` en breek zo nodig af met `Stop-DscConfiguration -Force`.

## Controle achteraf

Verifieer met read-only cmdlets of de huidige servertoestand exact overeenkomt met de gedefinieerde configuratie en bekijk het resultaat van de laatste DSC-run.

```powershell safe
Test-DscConfiguration -Detailed | Select-Object InDesiredState, ResourcesInDesiredState, ResourcesNotInDesiredState
Get-DscConfigurationStatus | Select-Object Status, Type, StartDate, DurationInSeconds
```

Controleer dat `InDesiredState` de waarde `True` teruggeeft, dat `ResourcesNotInDesiredState` leeg is en dat `Status` op `Success` staat.
---
id: wsrv-powershell-winrm-https-certificaat
title: WinRM over HTTPS (poort 5986) configureren met een AD CS-servercertificaat
category: windows-server
subcategory: PowerShell & Automatisering
description: Beveilig PowerShell Remoting door een WinRM HTTPS-listener op poort 5986 te koppelen aan een vertrouwd AD CS-servercertificaat en de firewall in te richten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, WinRM, AD CS, TLS]
tags: [winrm, https, poort 5986, certificaat, ad cs, psremoting, wsman, firewall]
wp: [P2-K1-W1, P2-K2-W1]
related: [winrm-enable-psremoting-troubleshooting, adcs-enterprise-ca-concept-installatie, wsrv-powershell-double-hop-credssp-kerberos]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard gebruikt PowerShell Remoting via WinRM een HTTP-listener op TCP-poort 5985 met berichtversleuteling op Kerberos-niveau. In streng beveiligde netwerken, DMZ-segmenten of omgevingen waar beheer ook via niet-domeinclients of strikte TLS-eisen verloopt, is WinRM over HTTPS op TCP-poort 5986 verplicht.

Een WinRM HTTPS-listener vereist een servercertificaat in `Cert:\LocalMachine\My` met Enhanced Key Usage (EKU) `Server Authentication` (`1.3.6.1.5.5.7.3.1`), een bijbehorende privésleutel en een Subject of Subject Alternative Name (SAN) die overeenkomt met de FQDN van de server. In een Active Directory-domein met AD CS rol je dit certificaat uit via Autoenrollment of een sjabloon op basis van Computer/Web Server.

| Eigenschap | WinRM HTTP (5985) | WinRM HTTPS (5986) |
| --- | --- | --- |
| Standaard TCP-poort | `5985` | `5986` |
| Transportbeveiliging | Kerberos/NTLM-payloadversleuteling | TLS 1.2/1.3 met servercertificaat |
| Certificaat vereist | Nee | Ja (`LocalMachine\My`, EKU Server Auth) |
| Client-aanroep | `Enter-PSSession -ComputerName ...` | `Enter-PSSession -ComputerName ... -UseSSL` |
| Geschikt buiten AD-vertrouwensrelatie | Beperkt (TrustedHosts nodig) | Ja, mits CA vertrouwd is |

## Stappenplan

Controleer eerst welke WinRM-listeners al bestaan en zoek een geldig servercertificaat met privésleutel op in de lokale computeropslag.

```powershell safe
Get-ChildItem -Path WSMan:\localhost\Listener | Select-Object Name, Keys
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object {
        $_.HasPrivateKey -and
        $_.NotAfter -gt (Get-Date) -and
        ($_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.5.5.7.3.1")
    } |
    Select-Object Subject, Thumbprint, NotAfter
```

Koppel het gevonden certificaat aan een nieuwe WinRM HTTPS-listener en open TCP-poort 5986 in de Windows Defender Firewall voor het domeinprofiel. Vervang de FQDN indien nodig door de volledige hostnaam van de server.

```powershell change admin
$fqdn = ([System.Net.Dns]::GetHostEntry($env:COMPUTERNAME)).HostName
$cert = Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object {
        $_.HasPrivateKey -and
        $_.NotAfter -gt (Get-Date) -and
        ($_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.5.5.7.3.1") -and
        ($_.DnsNameList.Unicode -contains $fqdn)
    } |
    Sort-Object NotAfter -Descending |
    Select-Object -First 1

if (-not $cert) {
    throw "Geen geldig servercertificaat gevonden voor $fqdn."
}

New-Item -Path WSMan:\localhost\Listener `
    -Transport HTTPS `
    -Address * `
    -HostName $fqdn `
    -CertificateThumbprint $cert.Thumbprint `
    -Force

New-NetFirewallRule -DisplayName "Windows Remote Management (HTTPS-In)" `
    -Name "WINRM-HTTPS-In-TCP" `
    -Profile Domain `
    -Direction Inbound `
    -Action Allow `
    -Protocol TCP `
    -LocalPort 5986
```

Optioneel kun je na een succesvolle test de onversleutelde HTTP-listener uitschakelen zodat beheer uitsluitend over HTTPS verloopt.

```powershell danger admin
Get-ChildItem -Path WSMan:\localhost\Listener |
    Where-Object { $_.Keys -contains "Transport=HTTP" } |
    Remove-Item -Recurse -Force
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van de geconfigureerde WinRM-listener via `winrm enumerate` en het testen van een HTTPS-verbinding naar `SRV-APP01.contoso.local`.

```text output
PS C:\> winrm enumerate winrm/config/listener
Listener
    Address = *
    Transport = HTTPS
    Port = 5986
    Hostname = SRV-APP01.contoso.local
    Enabled = true
    URLPrefix = wsman
    CertificateThumbprint = A1B2C3D4E5F60718293A4B5C6D7E8F9012345678
    ListeningOn = 10.10.20.15, 127.0.0.1, ::1

PS C:\> Test-WSMan -ComputerName "SRV-APP01.contoso.local" -UseSSL

wsmid           : http://schemas.dmtf.org/wbem/wsman/identity/1/wsmanidentity.xsd
ProtocolVersion : http://schemas.dmtf.org/wbem/wsman/wsman/1.0/wsman.xsd
ProductVendor   : Microsoft Corporation
ProductVersion  : OS: 0.0.0 SP: 0.0 Stack: 3.0
```

## Veelvoorkomende fouten

- **Hostname komt niet overeen met certificaat-SAN:** Verbinden op korte naam (`SRV-APP01`) of IP-adres terwijl het certificaat alleen `SRV-APP01.contoso.local` bevat, leidt tot een TLS-validatiefout. Gebruik altijd de FQDN of neem extra DNS-namen op in de SAN.
- **Certificaat zonder privésleutel of zonder Server Authentication EKU:** WinRM weigert het certificaat met foutcode `0x8033809d`. Controleer of `HasPrivateKey` op `True` staat en of EKU `1.3.6.1.5.5.7.3.1` aanwezig is.
- **Thumbprint verouderd na certificaatvernieuwing:** Wanneer AD CS het servercertificaat automatisch vernieuwt, krijgt het nieuwe certificaat een andere thumbprint. De WinRM-listener blijft echter verwijzen naar de oude thumbprint totdat je de listener bijwerkt.
- **Firewallregel staat alleen op Private of Domain:** Als een beheerwerkstation via een ander profiel of routingsegment verbindt, blokkeert de firewall poort 5986. Controleer met `Test-NetConnection -Port 5986`.

## Controle achteraf

Test vanaf een beheerstation zowel de netwerkbereikbaarheid op poort 5986 als een echte WinRM-sessie over TLS.

```powershell safe
Test-NetConnection -ComputerName "SRV-APP01.contoso.local" -Port 5986 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
Test-WSMan -ComputerName "SRV-APP01.contoso.local" -UseSSL
Invoke-Command -ComputerName "SRV-APP01.contoso.local" -UseSSL -ScriptBlock { $env:COMPUTERNAME }
```

Controleer dat `TcpTestSucceeded` gelijk is aan `True`, dat `Test-WSMan` zonder certificaatfout antwoordt en dat `Invoke-Command` de juiste servernaam retourneert.
---
id: wsrv-powershell-double-hop-credssp-kerberos
title: PowerShell Remoting double-hop oplossen met Resource-Based Constrained Delegation en CredSSP
category: windows-server
subcategory: PowerShell & Automatisering
description: Los authenticatiefouten bij het aanspreken van een tweede server vanuit een PowerShell Remoting-sessie veilig op met Kerberos Resource-Based Constrained Delegation of CredSSP.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos, WinRM]
tags: [double-hop, psremoting, kerberos, rbcd, credssp, delegatie, active directory, authenticatie]
wp: [P2-K1-W2, P2-K2-W2]
related: [winrm-enable-psremoting-troubleshooting, wsrv-powershell-winrm-https-certificaat, windows-server-jea-rollen-beperkte-beheertaken]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je vanaf een beheerwerkstation (`WS-ADM01`) via PowerShell Remoting verbinding maakt met een tussenserver (`SRV-APP01`) en van daaruit een SMB-share of SQL-database op een derde server (`SRV-FS01`) probeert te benaderen, treedt het bekende double-hop probleem op. Uit veiligheidsoverwegingen geeft Kerberos jouw referenties standaard niet door vanaf de eerste server naar de tweede server, waardoor de actie faalt met `Access is denied`.

Er zijn twee gangbare oplossingen: Resource-Based Constrained Delegation (RBCD) op het doelcomputeraccount in Active Directory, of CredSSP. RBCD heeft in moderne Windows Server-omgevingen sterk de voorkeur omdat referenties niet in platte tekst naar het geheugen van de tussenserver worden gestuurd en de delegatie strikt wordt beperkt tot expliciet vertrouwde computeraccounts. CredSSP mag alleen tijdelijk en strikt afgebakend worden gebruikt wanneer Kerberos-delegatie niet mogelijk is.

| Methode | Beveiligingsniveau | Gevoelig voor credential theft op tussenserver | Aanbevolen gebruik |
| --- | --- | --- | --- |
| Resource-Based Constrained Delegation (RBCD) | Hoog | Nee (geen wachtwoord op tussenserver) | Standaardkeuze in AD-domeinen |
| CredSSP | Laag tot gemiddeld | Ja (beheerreferenties in LSASS van tussenserver) | Alleen tijdelijke noodoplossing |
| JEA met RunAsVirtualAccount / gMSA | Zeer hoog | Nee | Vaste gedelegeerde beheertaken |
| Expliciete `-Credential` in sessie | Gemiddeld | Beperkt tot sessieduur | Ad-hoc opdrachten zonder delegatie |

## Stappenplan

Reproduceer eerst het double-hop probleem vanaf het beheerwerkstation om te bevestigen dat de eerste hop werkt maar de tweede hop geweigerd wordt.

```powershell safe
Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    whoami
    Get-ChildItem -Path "\\SRV-FS01.contoso.local\ShareData" -ErrorAction Stop
}
```

Configureer vervolgens Resource-Based Constrained Delegation op een domeincontroller of beheerstation met de `ActiveDirectory`-module. Je geeft hiermee aan dat doelserver `SRV-FS01` gedelegeerde Kerberos-tickets van tussenserver `SRV-APP01` accepteert.

```powershell change admin
Import-Module ActiveDirectory

$tussenServer = Get-ADComputer -Identity "SRV-APP01"
Set-ADComputer -Identity "SRV-FS01" -PrincipalsAllowedToDelegateToAccount $tussenServer

# Kerberos-tickets op de tussenserver verversen zodat de wijziging direct werkt
Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    klist purge -li 0x3e7
}
```

Als je in een uitzonderingsgeval toch CredSSP moet gebruiken (bijvoorbeeld voor een legacy-installer), schakel dit dan alleen in voor de exacte doelhost en schakel het na afloop weer uit.

```powershell danger admin
# Op het beheerwerkstation (client): alleen specifieke server toestaan
Enable-WSManCredSSP -Role Client -DelegateComputer "SRV-APP01.contoso.local" -Force

# Op de tussenserver (server): CredSSP-rol inschakelen
Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    Enable-WSManCredSSP -Role Server -Force
}
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe het instellen van RBCD op `SRV-FS01` de `Access is denied`-fout oplost zonder dat CredSSP nodig is.

```text output
PS C:\> Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    Get-ChildItem -Path "\\SRV-FS01.contoso.local\ShareData"
}
Access is denied
    + CategoryInfo          : PermissionDenied: (\\SRV-FS01.contoso.local\ShareData:String) [Get-ChildItem]

PS C:\> Set-ADComputer -Identity "SRV-FS01" -PrincipalsAllowedToDelegateToAccount (Get-ADComputer "SRV-APP01")

PS C:\> Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    Get-ChildItem -Path "\\SRV-FS01.contoso.local\ShareData" | Select-Object Name, LastWriteTime
}

Name              LastWriteTime
----              -------------
rapport-2026.csv  9-12-2026 08:40:12
deploy-notes.txt  8-12-2026 16:11:05
```

## Veelvoorkomende fouten

- **Gebruikersaccount is beschermd tegen delegatie:** Accounts in de groep `Protected Users` of met de vlag `Account is sensitive and cannot be delegated` worden door Kerberos nooit gedelegeerd, ook niet bij RBCD. Gebruik voor dergelijke taken een apart beheer- of serviceaccount.
- **Verouderd Kerberos-ticket op de tussenserver:** Na het aanpassen van `PrincipalsAllowedToDelegateToAccount` kan de tussenserver nog een oud ticket in cache hebben. Voer `klist purge -li 0x3e7` uit op de tussenserver of wacht op ticketvernieuwing.
- **Unconstrained Delegation per ongeluk gebruikt:** Kies nooit voor *Trust this computer for delegation to any service* in AD; daarmee kan een gecompromitteerde tussenserver zich voordoen als elke gebruiker richting elke service in het domein.
- **CredSSP vergeten uit te schakelen:** Laat `Enable-WSManCredSSP` niet permanent openstaan met wildcard `*`. Schakel het na afloop uit met `Disable-WSManCredSSP -Role Client` en `-Role Server`.

## Controle achteraf

Controleer op de doelserver in Active Directory welke computeraccounts delegatierechten hebben en test de tweede hop opnieuw zonder `-Authentication CredSSP`.

```powershell safe
Get-ADComputer -Identity "SRV-FS01" -Properties PrincipalsAllowedToDelegateToAccount |
    Select-Object Name, PrincipalsAllowedToDelegateToAccount

Invoke-Command -ComputerName "SRV-APP01.contoso.local" -ScriptBlock {
    Test-Path -Path "\\SRV-FS01.contoso.local\ShareData"
}
```

Controleer dat alleen het beoogde tussenserveraccount in `PrincipalsAllowedToDelegateToAccount` staat en dat `Test-Path` de waarde `True` teruggeeft.
---
id: wsrv-powershell-scheduled-tasks-gpo-cmdlets
title: Geplande taken op Windows Server aanmaken en beheren met PowerShell
category: windows-server
subcategory: PowerShell & Automatisering
description: Maak, beheer en controleer betrouwbare geplande taken op Windows Server met de ScheduledTasks-module, inclusief juiste uitvoerrechten en foutafhandeling.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Task Scheduler]
tags: [scheduled tasks, task scheduler, register-scheduledtask, automatisering, powershell, onderhoud, gmsa, logging]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsrv-powershell-server-health-rapport-html, wsrv-powershell-transcript-gecentraliseerd, windows-server-services-herstelopties-sc]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Terugkerende beheertaken op Windows Server — zoals logrotatie, gezondheidsrapportages of back-upcontroles — worden het betrouwbaarst uitgevoerd via Windows Task Scheduler. Met de ingebouwde PowerShell-module `ScheduledTasks` leg je taken volledig reproduceerbaar vast in code, zonder foutgevoelig handmatig klikwerk in `taskschd.msc`.

Een geplande taak bestaat uit vier afzonderlijke bouwstenen: een actie (`New-ScheduledTaskAction`), een trigger (`New-ScheduledTaskTrigger`), een uitvoercontext of principal (`New-ScheduledTaskPrincipal`) en taakinstellingen (`New-ScheduledTaskSettingsSet`). Door taken in een eigen taakmap zoals `\Beheer\` te plaatsen, houd je eigen automatisering overzichtelijk gescheiden van standaard Windows-systeemtaken.

| Cmdlet | Rol in taakdefinitie | Praktijkvoorbeeld |
| --- | --- | --- |
| `New-ScheduledTaskAction` | Welk programma en argumenten starten | `powershell.exe -NoProfile -File ...` |
| `New-ScheduledTaskTrigger` | Wanneer de taak draait | Dagelijks om 06:00 of bij opstarten |
| `New-ScheduledTaskPrincipal` | Onder welk account en rechtenniveau | `SYSTEM` of gMSA met `-RunLevel Highest` |
| `New-ScheduledTaskSettingsSet` | Time-out, herstart bij fout, overlap | `-ExecutionTimeLimit`, `-MultipleInstances IgnoreNew` |
| `Register-ScheduledTask` | Registreert de taak in Task Scheduler | Opslaan onder `-TaskPath "\Beheer\"` |

## Stappenplan

Controleer eerst welke eigen taken er al op de server aanwezig zijn en of het doelsysteem het uit te voeren script daadwerkelijk op de juiste locatie heeft staan.

```powershell safe
Get-ScheduledTask -TaskPath "\Beheer\" -ErrorAction SilentlyContinue |
    Select-Object TaskName, State, Author
Test-Path -Path "C:\Scripts\Dagelijkse-Controle.ps1"
```

Maak daarna de vier taakcomponenten aan en registreer de taak onder `\Beheer\`. Gebruik `-ExecutionPolicy Bypass` alleen voor een scriptmap die uitsluitend door Administrators beschrijfbaar is, of teken het script met een intern code-signing certificaat.

```powershell change admin
$actie = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy RemoteSigned -File "C:\Scripts\Dagelijkse-Controle.ps1"'

$trigger = New-ScheduledTaskTrigger -Daily -At "06:00"

$principal = New-ScheduledTaskPrincipal `
    -UserId "NT AUTHORITY\SYSTEM" `
    -LogonType ServiceAccount `
    -RunLevel Highest

$instellingen = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1) `
    -MultipleInstances IgnoreNew `
    -RestartCount 2 `
    -RestartInterval (New-TimeSpan -Minutes 5)

Register-ScheduledTask `
    -TaskName "Dagelijkse-ServerControle" `
    -TaskPath "\Beheer\" `
    -Action $actie `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $instellingen `
    -Description "Voert dagelijks de geautomatiseerde servercontrole uit." `
    -Force
```

Start de taak direct eenmalig handmatig om te verifiëren dat het script zonder interactieve prompts doorloopt.

```powershell change admin
Start-ScheduledTask -TaskPath "\Beheer\" -TaskName "Dagelijkse-ServerControle"
```

## Voorbeeld

Onderstaande uitvoer op testserver `SRV-MON01.contoso.local` toont de geregistreerde taak en het resultaat van de eerste uitvoering via `Get-ScheduledTaskInfo`.

```text output
PS C:\> Get-ScheduledTask -TaskPath "\Beheer\" -TaskName "Dagelijkse-ServerControle"

TaskPath                                       TaskName                          State
--------                                       --------                          -----
\Beheer\                                       Dagelijkse-ServerControle         Ready

PS C:\> Get-ScheduledTaskInfo -TaskPath "\Beheer\" -TaskName "Dagelijkse-ServerControle"

LastRunTime        : 9-12-2026 11:04:18
LastTaskResult     : 0
NextRunTime        : 10-12-2026 06:00:00
NumberOfMissedRuns : 0
TaskName           : Dagelijkse-ServerControle
TaskPath           : \Beheer\
```

## Veelvoorkomende fouten

- **Resultaatcode `0x1` of `2147942401` (Incorrect function):** Meestal veroorzaakt door een fout in het scriptpad, ontbrekende aanhalingstekens rond spaties of een geblokkeerd ExecutionPolicy. Test exact dezelfde `powershell.exe`-opdrachtregel eerst interactief.
- **Taak blijft hangen in status `Running`:** Het script wacht op gebruikersinvoer (bijvoorbeeld `Read-Host` of een bevestigingsprompt). Gebruik altijd `-NonInteractive` en `-Confirm:$false` in geautomatiseerde scripts.
- **Geen toegang tot netwerkshares onder `SYSTEM`:** `NT AUTHORITY\SYSTEM` authenticeert op het netwerk als het computeraccount (`CONTOSO\SRV-MON01$`). Geef het computeraccount rechten op de doelshare of gebruik een Group Managed Service Account (gMSA).
- **Onbeveiligde scriptmap:** Als normale gebruikers schrijfrechten hebben op `C:\Scripts\`, vormt een taak onder `SYSTEM` een direct privilege-escalation risico. Beperk NTFS-schrijfrechten op de scriptmap tot `SYSTEM` en `Administrators`.

## Controle achteraf

Controleer na het testen de laatste uitvoerstatus, de geplande volgende uitvoertijd en recente gebeurtenissen in het TaskScheduler-logboek.

```powershell safe
Get-ScheduledTaskInfo -TaskPath "\Beheer\" -TaskName "Dagelijkse-ServerControle" |
    Select-Object TaskName, LastRunTime, LastTaskResult, NextRunTime

Get-WinEvent -LogName "Microsoft-Windows-TaskScheduler/Operational" -MaxEvents 5 |
    Where-Object { $_.Message -like "*Dagelijkse-ServerControle*" } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer dat `LastTaskResult` gelijk is aan `0` (succesvol afgerond) en dat `NextRunTime` overeenkomt met het ingestelde tijdstip.
---
id: wsrv-powershell-cim-wmi-serverinventaris
title: Hardware, BIOS, schijven en services op afstand inventariseren met Get-CimInstance
category: windows-server
subcategory: PowerShell & Automatisering
description: Verzamel gestructureerd hardware-, besturingssysteem-, schijf- en servicegegevens van meerdere Windows Servers via moderne CIM-sessies over WinRM.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, CIM, WMI, WinRM]
tags: [cim, get-ciminstance, wmi, serverinventaris, winrm, new-cimsession, hardware, csv]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-patchniveau-inventaris-meerdere-servers, winrm-enable-psremoting-troubleshooting, wsrv-powershell-server-health-rapport-html]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor capaciteitsbeheer, licentiecontroles en CMDB-bijwerking heb je regelmatig een actueel overzicht nodig van hardware, besturingssysteemversies, BIOS-informatie en vrije schijfruimte op alle Windows Servers. De oudere `Get-WmiObject`-cmdlet gebruikt DCOM/RPC over willekeurige hoge poorten en bestaat niet meer in PowerShell 7. De moderne opvolger `Get-CimInstance` communiceert via WS-Man (WinRM) over één vaste poort (5985 of 5986) en ondersteunt herbruikbare sessies.

Door eerst met `New-CimSession` verbindingen op te bouwen en daarna meerdere CIM-klassen over dezelfde sessie op te vragen, blijft de netwerkoverhead laag en werkt het script snel over tientallen servers tegelijk.

| CIM-klasse (`root\cimv2`) | Relevante informatie | Veelgebruikte eigenschappen |
| --- | --- | --- |
| `Win32_OperatingSystem` | OS-versie, build, laatste herstart | `Caption`, `Version`, `LastBootUpTime`, `FreePhysicalMemory` |
| `Win32_ComputerSystem` | Fabrikant, model, RAM, domein | `Manufacturer`, `Model`, `TotalPhysicalMemory`, `NumberOfLogicalProcessors` |
| `Win32_BIOS` | Serienummer en firmwareversie | `SerialNumber`, `SMBIOSBIOSVersion`, `ReleaseDate` |
| `Win32_LogicalDisk` | Lokale volumes en vrije ruimte | `DeviceID`, `Size`, `FreeSpace` (met `DriveType=3`) |
| `Win32_Service` | Services, starttype en account | `Name`, `State`, `StartMode`, `StartName` |

## Stappenplan

Voer eerst een snelle lokale proef uit om te zien welke gegevens de belangrijkste CIM-klassen teruggeven.

```powershell safe
Get-CimInstance -ClassName Win32_OperatingSystem |
    Select-Object CSName, Caption, Version, LastBootUpTime
Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType = 3" |
    Select-Object DeviceID,
        @{Name='GrootteGB';Expression={[math]::Round($_.Size / 1GB, 1)}},
        @{Name='VrijGB';Expression={[math]::Round($_.FreeSpace / 1GB, 1)}}
```

Bouw daarna een inventarisatiescript dat herbruikbare CIM-sessies opent naar een lijst met servers, de gegevens samenvoegt in een schoon object en het resultaat exporteert naar CSV. Ruim de CIM-sessies altijd op in een `finally`-blok.

```powershell change admin
$servers = @("SRV-DC01.contoso.local", "SRV-FS01.contoso.local", "SRV-APP01.contoso.local")
$uitvoerPad = "C:\Reports\ServerInventaris-$(Get-Date -Format 'yyyyMMdd').csv"
New-Item -Path (Split-Path $uitvoerPad) -ItemType Directory -Force | Out-Null

$sessies = New-CimSession -ComputerName $servers -ErrorAction SilentlyContinue
$resultaat = @()

try {
    foreach ($sessie in $sessies) {
        $os   = Get-CimInstance -CimSession $sessie -ClassName Win32_OperatingSystem
        $cs   = Get-CimInstance -CimSession $sessie -ClassName Win32_ComputerSystem
        $bios = Get-CimInstance -CimSession $sessie -ClassName Win32_BIOS
        $cSchijf = Get-CimInstance -CimSession $sessie -ClassName Win32_LogicalDisk -Filter "DeviceID = 'C:'"

        $resultaat += [PSCustomObject]@{
            Server        = $sessie.ComputerName
            OS            = $os.Caption
            Build         = $os.BuildNumber
            Fabrikant     = $cs.Manufacturer
            Model         = $cs.Model
            Serienummer   = $bios.SerialNumber
            RAM_GB        = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
            C_Vrij_GB     = [math]::Round($cSchijf.FreeSpace / 1GB, 1)
            LaatsteBoot   = $os.LastBootUpTime
        }
    }
}
finally {
    if ($sessies) {
        Remove-CimSession -CimSession $sessies
    }
}

$resultaat | Export-Csv -Path $uitvoerPad -NoTypeInformation -Encoding UTF8
```

## Voorbeeld

Onderstaande voorbeelduitvoer toont de tabelweergave van de verzamelde inventaris voor drie testservers in `contoso.local`.

```text output
Server                 OS                                    Build RAM_GB C_Vrij_GB LaatsteBoot
------                 --                                    ----- ------ --------- -----------
SRV-DC01.contoso.local Microsoft Windows Server 2022 Standard 20348   16.0      64.2 1-12-2026 03:12:04
SRV-FS01.contoso.local Microsoft Windows Server 2022 Standard 20348   32.0      48.7 1-12-2026 03:18:45
SRV-APP01.contoso.local Microsoft Windows Server 2025 Standard 26100  32.0      81.5 5-12-2026 04:02:11
```

## Veelvoorkomende fouten

- **Filteren met `Where-Object` in plaats van `-Filter`:** Haal bij grote klassen zoals `Win32_LogicalDisk` of `Win32_Service` alleen de benodigde instanties op met `-Filter "DriveType = 3"` of `-Filter "StartMode = 'Auto'"`. Dat beperkt het dataverkeer over het netwerk aanzienlijk.
- **WinRM niet actief op oudere servers:** `New-CimSession` gebruikt standaard WS-Man. Als een verouderde server alleen DCOM ondersteunt, geef dan `-SessionOption (New-CimSessionOption -Protocol Dcom)` mee als tijdelijke fallback.
- **Vergeten CIM-sessies te sluiten:** Openblijvende sessies bezetten geheugen en verbindingen op zowel het beheerstation als de doelservers. Sluit ze altijd af met `Remove-CimSession`.
- **Onbereikbare server breekt de hele lus af:** Vang verbindingsfouten af per server met `-ErrorAction SilentlyContinue` en `-ErrorVariable`, zodat één uitgeschakelde server het volledige rapport niet onderbreekt.

## Controle achteraf

Controleer het gegenereerde CSV-bestand en verifieer dat er geen open CIM-sessies zijn achtergebleven in de huidige PowerShell-sessie.

```powershell safe
Import-Csv -Path "C:\Reports\ServerInventaris-$(Get-Date -Format 'yyyyMMdd').csv" | Format-Table -AutoSize
Get-CimSession
```

Controleer dat alle verwachte servers in het CSV-overzicht staan zonder lege velden en dat `Get-CimSession` geen actieve sessies meer teruggeeft.
---
id: wsrv-powershell-eventlog-get-winevent-xpath
title: Windows Event Logs snel doorzoeken met Get-WinEvent, FilterHashtable en XPath
category: windows-server
subcategory: PowerShell & Automatisering
description: Doorzoek grote Windows Event Logs razendsnel server-side met Get-WinEvent, FilterHashtable en XPath-queries voor foutanalyse en security-onderzoek.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Event Log, XPath]
tags: [get-winevent, event log, filterhashtable, xpath, troubleshooting, security log, auditing, powershell]
wp: [B1-K2-W2, P2-K2-W2]
related: [windows-server-event-subscriptions-wec-wef, wsrv-powershell-transcript-gecentraliseerd, wsrv-powershell-server-health-rapport-html]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij incidenten of beveiligingsonderzoek op Windows Server bevatten logboeken zoals `Security`, `System` en `Microsoft-Windows-PowerShell/Operational` vaak honderdduizenden gebeurtenissen. Het ophalen van alle events met `Get-WinEvent -LogName Security | Where-Object ...` is traag en belast het netwerk onnodig omdat alle filtering pas achteraf aan de clientzijde plaatsvindt.

De cmdlet `Get-WinEvent` ondersteunt server-side filtering via `-FilterHashtable` en `-FilterXPath`. Hiermee verwerkt de Windows Event Log-service het filter direct bij de bron voordat resultaten worden teruggestuurd. Met `-FilterXPath` kun je bovendien filteren op specifieke XML-velden in `EventData`, zoals een specifieke gebruikersnaam (`TargetUserName`) of bron-IP bij mislukte aanmeldingen (Event ID 4625).

| Filterparameter | Snelheid | Geschikt voor | Beperking |
| --- | --- | --- | --- |
| `-FilterHashtable` | Zeer snel (server-side) | LogName, Id, Level, StartTime, ProviderName | Beperkte filtering op `EventData`-velden |
| `-FilterXPath` | Zeer snel (server-side) | Exacte XML-velden zoals `TargetUserName` of `IpAddress` | Strengere XPath 1.0-syntaxis |
| `-FilterXml` | Zeer snel (server-side) | Complexe queries uit Event Viewer hergebruiken | Meer schrijfwerk in XML |
| `Where-Object` (pipeline) | Traag (client-side) | Alleen als nabewerking op kleine voorselectie | Haalt eerst het hele logboek op |

## Stappenplan

Gebruik eerst `-FilterHashtable` om snel alle fouten (`Level = 2`) en kritieke meldingen (`Level = 1`) uit het `System`-logboek van de afgelopen 24 uur op te halen.

```powershell safe
$filter = @{
    LogName   = "System"
    Level     = 1, 2
    StartTime = (Get-Date).AddHours(-24)
}

Get-WinEvent -FilterHashtable $filter -MaxEvents 50 |
    Select-Object TimeCreated, Id, ProviderName, LevelDisplayName, Message |
    Format-Table -AutoSize -Wrap
```

Gebruik daarna `-FilterXPath` om in het `Security`-logboek gericht te zoeken naar mislukte aanmeldingen (Event ID `4625`) voor een specifiek account in het afgelopen uur (`3600000` milliseconden).

```powershell safe
$xpath = @"
*[System[(EventID=4625) and TimeCreated[timediff(@SystemTime) <= 3600000]]
  and EventData[Data[@Name='TargetUserName']='j.jansen']]
"@

Get-WinEvent -LogName "Security" -FilterXPath $xpath -ErrorAction SilentlyContinue |
    ForEach-Object {
        $xml = [xml]$_.ToXml()
        $data = @{}
        foreach ($item in $xml.Event.EventData.Data) {
            $data[$item.Name] = $item.'#text'
        }
        [PSCustomObject]@{
            Tijdstip   = $_.TimeCreated
            Account    = $data['TargetUserName']
            LogonType  = $data['LogonType']
            BronIP     = $data['IpAddress']
            SubStatus  = $data['SubStatus']
        }
    } | Format-Table -AutoSize
```

Wil je meerdere domeincontrollers of lidservers tegelijk doorzoeken, combineer `Get-WinEvent` dan met `Invoke-Command` zodat elke server lokaal filtert en alleen de treffers terugstuurt.

```powershell safe
$servers = @("SRV-DC01.contoso.local", "SRV-DC02.contoso.local")
Invoke-Command -ComputerName $servers -ScriptBlock {
    Get-WinEvent -FilterHashtable @{
        LogName   = "System"
        Id        = 7031, 7034
        StartTime = (Get-Date).AddDays(-7)
    } -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
} | Select-Object PSComputerName, TimeCreated, Id, Message
```

## Voorbeeld

Onderstaande voorbeelduitvoer op `SRV-DC01.contoso.local` toont het resultaat van de XPath-query op mislukte aanmeldingen uit het `Security`-logboek.

```text output
Tijdstip            Account  LogonType BronIP        SubStatus
--------            -------  --------- ------        ---------
9-12-2026 11:22:09  j.jansen 3         10.10.40.82   0xc000006a
9-12-2026 11:22:14  j.jansen 3         10.10.40.82   0xc000006a
9-12-2026 11:23:01  j.jansen 3         10.10.40.82   0xc000006a
```

## Veelvoorkomende fouten

- **`No events were found that match the specified selection criteria`:** Dit is geen echte fout maar een terminating-achtige melding wanneer een query 0 treffers oplevert. Vang dit netjes af met `-ErrorAction SilentlyContinue`.
- **Onvoldoende rechten op het `Security`-logboek:** Voor het lezen van `Security` zijn Administrator-rechten of lidmaatschap van de groep `Event Log Readers` vereist. Start PowerShell verhoogd.
- **Hoofdlettergevoeligheid in XPath-attribuutnamen:** XPath is hoofdlettergevoelig. `EventID` en `TargetUserName` moeten exact overeenkomen met de XML-weergave van een voorbeeldgebeurtenis in Event Viewer.
- **Gebruik van `Get-EventLog` op moderne logs:** De verouderde cmdlet `Get-EventLog` kan alleen klassieke logboeken (`Application`, `System`, `Security`) lezen en werkt niet met moderne `Applications and Services Logs` zoals `Microsoft-Windows-PowerShell/Operational`.

## Controle achteraf

Controleer de exacte logboeknamen en het aantal beschikbare records op de server zodat je zeker weet dat je het juiste kanaal bevraagt en dat het logboek is ingeschakeld.

```powershell safe
Get-WinEvent -ListLog "Security", "System", "Microsoft-Windows-PowerShell/Operational" |
    Select-Object LogName, IsEnabled, RecordCount, MaximumSizeInBytes
```

Controleer dat `IsEnabled` op `True` staat en dat `MaximumSizeInBytes` ruim genoeg is ingesteld om relevante incidenthistorie te bewaren.
---
id: wsrv-powershell-transcript-gecentraliseerd
title: Centrale PowerShell-transcriptie naar een beveiligde SMB-share
category: windows-server
subcategory: PowerShell & Automatisering
description: Richt centrale PowerShell-transcriptie in via Group Policy of register naar een SMB-share met write-only rechten zodat alle sessies fraudebestendig worden vastgelegd.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, SMB, Active Directory, Auditing]
tags: [powershell transcriptie, auditing, smb-share, write-only, logging, group policy, beveiliging, forensics]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-event-subscriptions-wec-wef, wsrv-powershell-constrained-language-mode, wsrv-powershell-eventlog-get-winevent-xpath]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PowerShell-transcriptie legt automatisch elke opdracht én de volledige uitvoer van PowerShell-sessies vast in tekstbestanden met datum, gebruiker, computernaam en PID. Dit is onmisbaar voor auditing, wijzigingsbeheer en forensisch onderzoek na een beveiligingsincident, omdat ook niet-interactieve scripts en externe WinRM-sessies volledig worden vastgelegd.

Wanneer transcripties alleen lokaal op elke server worden opgeslagen, kan een aanvaller met lokale beheerrechten de bestanden eenvoudig verwijderen of aanpassen. Door de transcripties centraal weg te schrijven naar een speciale SMB-share met write-only (create/append) NTFS-rechten voor reguliere gebruikers en computeraccounts — en alleen leesrechten voor een strikt gescheiden auditgroep — voorkom je dat gebruikers elkaars of hun eigen logbestanden kunnen inzien of wissen.

| Onderdeel | Aanbevolen instelling | Reden |
| --- | --- | --- |
| Share-rechten | `Authenticated Users` + `Domain Computers`: Change | Fijnmazige beperking gebeurt via NTFS |
| NTFS-rechten (schrijvers) | Create Files / Create Folders / Write Attributes (This folder only) | Gebruikers mogen nieuwe logs schrijven, niet lezen of verwijderen |
| NTFS-rechten (auditors) | `GG-Sec-AuditReaders`: Read & Execute | Alleen security/auditors kunnen transcripties inzien |
| GPO-beleid | `Turn on PowerShell Transcription` = Enabled | Forceert transcriptie op alle domeinservers |
| Invocatie-headers | `Include invocation headers` = Enabled | Voegt exact tijdstip toe aan elke individuele opdracht |

## Stappenplan

Maak eerst op de centrale logserver (`SRV-LOG01`) de doelmap aan, schakel overerving uit en configureer write-only NTFS-rechten plus een beveiligde SMB-share.

```powershell change admin
$pad = "D:\Logs\PSTranscripts"
New-Item -Path $pad -ItemType Directory -Force | Out-Null

# Overerving uitschakelen en bestaande rechten verwijderen
$acl = Get-Acl -Path $pad
$acl.SetAccessRuleProtection($true, $false)

# Beheerders en SYSTEM volledig beheer
$regels = @(
    New-Object System.Security.AccessControl.FileSystemAccessRule("NT AUTHORITY\SYSTEM", "FullControl", "ContainerInherit,ObjectInherit", "None", "Allow")
    New-Object System.Security.AccessControl.FileSystemAccessRule("BUILTIN\Administrators", "FullControl", "ContainerInherit,ObjectInherit", "None", "Allow")
    # Schrijvers: alleen aanmaken in map en submappen, geen lees- of verwijderrechten
    New-Object System.Security.AccessControl.FileSystemAccessRule("CONTOSO\Domain Users", "CreateFiles,CreateDirectories,AppendData,WriteAttributes,WriteExtendedAttributes", "ContainerInherit", "None", "Allow")
    New-Object System.Security.AccessControl.FileSystemAccessRule("CONTOSO\Domain Computers", "CreateFiles,CreateDirectories,AppendData,WriteAttributes,WriteExtendedAttributes", "ContainerInherit", "None", "Allow")
)

foreach ($regel in $regels) {
    $acl.AddAccessRule($regel)
}
Set-Acl -Path $pad -AclObject $acl

New-SmbShare -Name "PSTranscripts$" `
    -Path $pad `
    -ChangeAccess "CONTOSO\Domain Users", "CONTOSO\Domain Computers" `
    -FullAccess "BUILTIN\Administrators" `
    -EncryptData $true
```

Activeer vervolgens de PowerShell-transcriptie via Group Policy (`Computer Configuration > Policies > Administrative Templates > Windows Components > Windows PowerShell > Turn on PowerShell Transcription`). Voor een snelle test op een losse server kun je dezelfde beleidsregistersleutels direct instellen.

```powershell change admin
$regPad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription"
New-Item -Path $regPad -Force | Out-Null
Set-ItemProperty -Path $regPad -Name "EnableTranscripting" -Type DWord -Value 1
Set-ItemProperty -Path $regPad -Name "EnableInvocationHeader" -Type DWord -Value 1
Set-ItemProperty -Path $regPad -Name "OutputDirectory" -Type String -Value "\\SRV-LOG01.contoso.local\PSTranscripts$"
```

## Voorbeeld

Na het openen van een nieuwe PowerShell-sessie op `SRV-APP01.contoso.local` wordt automatisch een datum-submap met transcriptbestand op de centrale share aangemaakt.

```text output
**********************
Windows PowerShell transcript start
Start time: 20261209114512
Username: CONTOSO\beheerder01
RunAs User: CONTOSO\beheerder01
Configuration Name: 
Machine: SRV-APP01 (Microsoft Windows NT 10.0.20348.0)
Host Application: C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe
Process ID: 4820
**********************
Command start time: 20261209114518
**********************
PS C:\> Get-Service W32Time

Status   Name               DisplayName
------   ----               -----------
Running  W32Time            Windows Time
```

## Veelvoorkomende fouten

- **Gebruikers kunnen elkaars transcripties lezen:** Als standaard `Users: Read` via NTFS-overerving actief blijft, kunnen gebruikers wachtwoorden of gevoelige uitvoer van beheerders teruglezen. Schakel overerving altijd uit en test met een normaal domeinaccount of lezen wordt geweigerd.
- **Share zonder SMB-encryptie:** Transcripties bevatten gevoelige beheeruitvoer. Schakel altijd `-EncryptData $true` in op de SMB-share zodat logdata versleuteld over het netwerk gaat.
- **Schijf van centrale logserver loopt vol:** Zonder retentiebeleid groeien transcripties continu door. Richt een geplande opschoon- of archiveertaak in die bestanden ouder dan bijvoorbeeld 90 dagen comprimeert of verplaatst.
- **Geen fallback bij onbereikbare share:** Als `SRV-LOG01` tijdelijk onbereikbaar is, kunnen opdrachten vertraging oplopen of ontbreken in de centrale map. Combineer transcriptie daarom altijd met Script Block Logging (Event ID 4104) via Windows Event Forwarding.

## Controle achteraf

Controleer op een doelserver de actieve registerinstellingen en verifieer op de logserver als auditor dat er nieuwe bestanden verschijnen terwijl een reguliere gebruiker de map niet mag opsommen.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription" |
    Select-Object EnableTranscripting, EnableInvocationHeader, OutputDirectory

Get-ChildItem -Path "D:\Logs\PSTranscripts" -Recurse -File |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 5 FullName, Length, LastWriteTime
```

Controleer dat `EnableTranscripting` en `EnableInvocationHeader` op `1` staan en dat recente `.txt`-bestanden uit de juiste datumsubmap aanwezig zijn.
---
id: wsrv-powershell-constrained-language-mode
title: PowerShell Constrained Language Mode controleren en combineren met AppLocker of WDAC
category: windows-server
subcategory: PowerShell & Automatisering
description: Beperk risicovolle PowerShell-mogelijkheden op Windows Server met Constrained Language Mode (CLM) in combinatie met AppLocker of Windows Defender Application Control.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, AppLocker, WDAC]
tags: [constrained language mode, clm, applocker, wdac, hardening, powershell security, code signing, taalmodus]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-jea-rollen-beperkte-beheertaken, wsrv-powershell-transcript-gecentraliseerd, wsrv-powershell-module-offline-installeren]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PowerShell biedt standaard toegang tot het volledige .NET-framework, COM-objecten en Win32 API-aanroepen via `Add-Type`. Voor systeembeheerders is dat krachtig, maar voor aanvallers biedt het mogelijkheden om beveiligingsmechanismes in het geheugen te omzeilen. PowerShell Constrained Language Mode (CLM) beperkt niet-vertrouwde sessies tot een veilige subset van PowerShell: standaard cmdlets en modules werken nog, maar willekeurige .NET-methoden, `Add-Type` en directe Win32-aanroepen worden geblokkeerd.

Het handmatig instellen van `$ExecutionContext.SessionState.LanguageMode` in een losse sessie biedt geen echte beveiliging, omdat een gebruiker simpelweg een nieuwe sessie kan starten. In productie wordt CLM daarom afgedwongen via AppLocker (Script Rules in Enforce-modus) of Windows Defender Application Control (WDAC). Zodra een van deze beleidssystemen actief is, schakelt PowerShell automatisch over op `ConstrainedLanguage` voor alle niet-vertrouwde scripts, terwijl digitaal ondertekende of expliciet toegestane beheerscripts in `FullLanguage` blijven draaien.

| Taalmodus | Beschikbare functies | Gebruikssituatie |
| --- | --- | --- |
| `FullLanguage` | Alle cmdlets, .NET-types, COM, `Add-Type` | Vertrouwde, ondertekende beheerscripts |
| `ConstrainedLanguage` | Standaard cmdlets en goedgekeurde types; geen willekeurige .NET/Win32 | Standaard voor niet-vertrouwde sessies onder AppLocker/WDAC |
| `RestrictedLanguage` | Alleen basisopdrachten, geen variabelen of scriptblokken | Zeer strikte gegevensbestanden (`.psd1`) |
| `NoLanguage` | Geen PowerShell-taalelementen, alleen expliciete commando's | JEA-endpoints (`Runspace`) |

## Stappenplan

Controleer eerst de huidige taalmodus van de PowerShell-sessie en of AppLocker-scriptregels of WDAC-beleid op de server actief zijn.

```powershell safe
$ExecutionContext.SessionState.LanguageMode
Get-AppLockerPolicy -Effective | Select-Object -ExpandProperty RuleCollections |
    Select-Object RuleCollectionType, EnforcementMode
Get-Service -Name AppIDSvc | Select-Object Name, Status, StartType
```

Om de werking van CLM veilig te testen op een testserver zonder direct een volledig AppLocker-beleid te forceren, kun je in een aparte test-sessie de omgevingsvariabele `__PSLockdownPolicy` controleren of tijdelijk in een kindproces testen, of direct een AppLocker-scriptbeleid met standaardregels en code-signingregel voorbereiden.

```powershell change admin
# Application Identity-service inschakelen (vereist voor AppLocker)
Set-Service -Name AppIDSvc -StartupType Automatic
Start-Service -Name AppIDSvc

# Controleer of een beheerscript geldig digitaal ondertekend is
Get-AuthenticodeSignature -FilePath "C:\Scripts\Beheer-Script.ps1" |
    Select-Object Path, Status, @{Name='Uitgever';Expression={$_.SignerCertificate.Subject}}
```

Zodra AppLocker Script Rules op `Enforce` staan (via GPO onder `Computer Configuration > Policies > Windows Settings > Security Settings > Application Control Policies > AppLocker > Script Rules`), worden scripts uit `C:\Windows\*`, `C:\Program Files\*` en scripts ondertekend door de interne PKI-uitgever in `FullLanguage` uitgevoerd, terwijl interactieve sessies van niet-beheerders in `ConstrainedLanguage` draaien. Test in een niet-vertrouwde sessie wat wel en niet is toegestaan.

```powershell safe
# Deze aanroep slaagt in FullLanguage, maar wordt geblokkeerd in ConstrainedLanguage
try {
    [System.Math]::Pow(2, 8)
}
catch {
    Write-Output "Geblokkeerd door CLM: $($_.Exception.Message)"
}
```

## Voorbeeld

Onderstaande voorbeelduitvoer op testserver `SRV-APP01.contoso.local` laat zien hoe een sessie onder een actief AppLocker-scriptbeleid automatisch in `ConstrainedLanguage` start en willekeurige .NET-aanroepen blokkeert.

```text output
PS C:\> $ExecutionContext.SessionState.LanguageMode
ConstrainedLanguage

PS C:\> [System.Math]::Pow(2, 8)
Cannot invoke method. Method invocation is supported only on core types in this language mode.
At line:1 char:1
+ [System.Math]::Pow(2, 8)
+ ~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : InvalidOperation: (:) [], RuntimeException
    + FullyQualifiedErrorId : MethodInvocationNotSupportedInConstrainedLanguage

PS C:\> Get-Service W32Time | Select-Object Name, Status

Name    Status
----    ------
W32Time Running
```

## Veelvoorkomende fouten

- **AppLocker staat op `AuditOnly` in plaats van `Enforce`:** In `AuditOnly`-modus schakelt PowerShell niet over naar `ConstrainedLanguage`, omdat AppLocker niets blokkeert. Gebruik `AuditOnly` eerst om legitieme scripts te inventariseren en schakel daarna over naar `Enforce`.
- **Verouderde PowerShell 2.0-engine nog geïnstalleerd:** PowerShell 2.0 ondersteunt geen CLM en geen Script Block Logging. Verwijder de functie `PowerShell-V2` op alle Windows Servers zodat niemand via `powershell.exe -Version 2` CLM kan omzeilen.
- **Legitieme beheerscripts breken na inschakelen:** Ongetekende scripts op `C:\Scripts\` vallen onder CLM en falen zodra ze .NET-klassen gebruiken. Onderteken interne scripts met een intern Code Signing-certificaat uit AD CS en sta die uitgever toe in AppLocker/WDAC.
- **`AppIDSvc` niet gestart:** Zonder draaiende Application Identity-service worden AppLocker-regels niet toegepast op de server.

## Controle achteraf

Controleer dat PowerShell v2 is verwijderd, dat de AppLocker-service draait en dat de juiste taalmodus actief is voor niet-vertrouwde sessies.

```powershell safe
Get-WindowsFeature -Name PowerShell-V2 | Select-Object Name, InstallState
Get-Service -Name AppIDSvc | Select-Object Name, Status, StartType
$ExecutionContext.SessionState.LanguageMode
```

Controleer dat `PowerShell-V2` de status `Available` of `Removed` heeft (niet `Installed`), dat `AppIDSvc` op `Running` staat en dat een niet-vertrouwde sessie `ConstrainedLanguage` meldt.
---
id: wsrv-powershell-module-offline-installeren
title: PowerShell-modules downloaden en offline installeren op geïsoleerde servers
category: windows-server
subcategory: PowerShell & Automatisering
description: Download PowerShell-modules inclusief afhankelijkheden op een beheerstation met internet en installeer ze veilig offline op Windows Servers zonder internettoegang.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, PowerShellGet]
tags: [powershell modules, offline installatie, save-module, psmodulepath, air-gapped, powershell gallery, afhankelijkheden, serverbeheer]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-core-sconfig, wsrv-powershell-constrained-language-mode, wsrv-powershell-dsc-lcm-pull-push]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Productieservers in een gesegmenteerd netwerk of air-gapped omgeving hebben terecht geen directe internettoegang tot de PowerShell Gallery (`PSGallery`). Toch zijn extra PowerShell-modules — zoals `SqlServer`, `ImportExcel` of DSC-resource-modules — regelmatig nodig voor beheer en automatisering.

Met `Save-Module` download je een module inclusief alle vereiste afhankelijkheden op een tijdelijk beheerstation met internettoegang naar een lokale map. Daarna kopieer je de map via een goedgekeurde beheerroute (bijvoorbeeld SMB of een interne repository) naar het juiste pad uit `$env:PSModulePath` op de doelserver, zodat elke gebruiker of geplande taak de module direct kan importeren.

| Doelpad in `$env:PSModulePath` | Scope | Gebruik |
| --- | --- | --- |
| `C:\Program Files\WindowsPowerShell\Modules` | Alle gebruikers (Windows PowerShell 5.1) | Aanbevolen voor servers en geplande taken |
| `C:\Program Files\PowerShell\Modules` | Alle gebruikers (PowerShell 7+) | Voor servers waarop PowerShell 7 is geïnstalleerd |
| `$HOME\Documents\WindowsPowerShell\Modules` | Alleen huidige gebruiker | Niet geschikt voor `SYSTEM`- of servicetaken |
| `C:\Windows\System32\WindowsPowerShell\v1.0\Modules` | Windows-systeemmodules | Nooit handmatig eigen modules in plaatsen |

## Stappenplan

Download op het beheerstation met internettoegang eerst de gewenste module met `Save-Module` naar een schone staging-map. Forceer zo nodig TLS 1.2 in Windows PowerShell 5.1.

```powershell change admin
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$stagingPad = "C:\Staging\PSModules"
New-Item -Path $stagingPad -ItemType Directory -Force | Out-Null

# Download module inclusief alle afhankelijkheden
Save-Module -Name "ImportExcel" -Path $stagingPad -Repository PSGallery
Get-ChildItem -Path $stagingPad -Recurse -Depth 2 | Select-Object FullName
```

Kopieer de gedownloade modulemap vervolgens naar de geïsoleerde doelserver (`SRV-FS01`) in `C:\Program Files\WindowsPowerShell\Modules`. Hef eventuele Zone.Identifier-blokkades op met `Unblock-File` als de bestanden via een zip-archief zijn overgezet.

```powershell change admin
$doelPad = "\\SRV-FS01.contoso.local\C$\Program Files\WindowsPowerShell\Modules"
Copy-Item -Path "C:\Staging\PSModules\*" -Destination $doelPad -Recurse -Force

# Op de doelserver: eventuele internetmarkering verwijderen
Invoke-Command -ComputerName "SRV-FS01.contoso.local" -ScriptBlock {
    Get-ChildItem -Path "C:\Program Files\WindowsPowerShell\Modules\ImportExcel" -Recurse -File |
        Unblock-File
}
```

Test op de doelserver of PowerShell de module automatisch herkent en zonder waarschuwingen kan laden.

```powershell safe
Invoke-Command -ComputerName "SRV-FS01.contoso.local" -ScriptBlock {
    Import-Module -Name "ImportExcel" -Force
    Get-Module -Name "ImportExcel" | Select-Object Name, Version, Path
}
```

## Voorbeeld

Onderstaande voorbeelduitvoer laat zien hoe de gedownloade module op `SRV-FS01.contoso.local` wordt herkend en geladen zonder internetverbinding.

```text output
PS C:\> Get-Module -ListAvailable -Name "ImportExcel"

    Directory: C:\Program Files\WindowsPowerShell\Modules

ModuleType Version    Name                                ExportedCommands
---------- -------    ----                                ----------------
Script     7.8.9      ImportExcel                         {Add-ConditionalFormatting, Add-ExcelChart, Export-Excel...}

PS C:\> Import-Module -Name "ImportExcel" -PassThru | Select-Object Name, Version, ModuleType

Name        Version ModuleType
----        ------- ----------
ImportExcel 7.8.9   Script
```

## Veelvoorkomende fouten

- **TLS 1.2 niet actief op het downloadstation:** Windows PowerShell 5.1 gebruikt soms standaard oudere TLS-versies, waardoor `Save-Module` faalt met `Unable to resolve package source`. Stel eerst `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12` in.
- **Bestanden geblokkeerd door Mark-of-the-Web:** Wanneer modules via een gedownload `.zip`-bestand op de server terechtkomen, blokkeert het ExecutionPolicy (`RemoteSigned`) de `.psm1`-bestanden. Voer altijd `Unblock-File` uit op de uitgepakte map.
- **Verkeerde mapstructuur gekopieerd:** PowerShell verwacht `Modules\<ModuleNaam>\<Versie>\<ModuleNaam>.psd1`. Als er een dubbele maplaag ontstaat bij het uitpakken, ziet `Get-Module -ListAvailable` de module niet.
- **Vergeten afhankelijkheden mee te nemen:** Wie handmatig één losse map kopieert zonder `Save-Module` te gebruiken, mist vereiste sub-modules. `Save-Module` downloadt afhankelijkheden automatisch in dezelfde staging-map.

## Controle achteraf

Verifieer op de doelserver welke versie van de module beschikbaar is en of de belangrijkste cmdlets uit de module oproepbaar zijn.

```powershell safe
Get-Module -ListAvailable -Name "ImportExcel" | Select-Object Name, Version, Path
Get-Command -Module "ImportExcel" | Select-Object -First 10 Name, CommandType
```

Controleer dat het pad naar `C:\Program Files\WindowsPowerShell\Modules` wijst en dat `Get-Command` de verwachte cmdlets zonder importfouten toont.
---
id: wsrv-powershell-server-health-rapport-html
title: Geautomatiseerd dagelijks servergezondheidsrapport genereren in PowerShell
category: windows-server
subcategory: PowerShell & Automatisering
description: Genereer automatisch een overzichtelijk dagelijks HTML-gezondheidsrapport voor meerdere Windows Servers met CPU-, RAM-, schijf- en servicestatus via PowerShell.
kind: script
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, CIM, Task Scheduler]
tags: [health check, monitoring, html-rapport, convertto-html, cim, schijfruimte, services, automatisering]
wp: [B1-K2-W2, P2-K1-W1]
related: [wsrv-powershell-cim-wmi-serverinventaris, wsrv-powershell-scheduled-tasks-gpo-cmdlets, windows-server-services-herstelopties-sc]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kort dagelijks gezondheidsrapport geeft systeembeheerders aan het begin van de werkdag direct inzicht in de staat van kritieke Windows Servers, nog voordat gebruikers storingen melden. Zelfs wanneer er een uitgebreid monitoringplatform draait, is een lichtgewicht PowerShell-rapport waardevol als onafhankelijke controle voor kleine omgevingen, beheeroverdrachten of onderhoudsvensters.

Met `Get-CimInstance` en `ConvertTo-Html` verzamel je binnen enkele seconden per server de belangrijkste kengetallen: uptime, geheugengebruik, laagste vrije schijfruimte, CPU-belasting en automatische services die onverwacht gestopt zijn. Door dit script via Task Scheduler elke ochtend te draaien, staat er automatisch een actueel rapport klaar op een centrale beheermap.

| Metriek | Bron (CIM-klasse) | Drempelwaarde voor aandacht |
| --- | --- | --- |
| Uptime | `Win32_OperatingSystem.LastBootUpTime` | Onverwacht kort (herstart) of > 45 dagen (geen patches) |
| CPU-belasting (%) | `Win32_Processor.LoadPercentage` | Structureel > 85% |
| Vrij geheugen (%) | `Win32_OperatingSystem` | Minder dan 15% vrij RAM |
| Vrije schijfruimte (%) | `Win32_LogicalDisk` (`DriveType=3`) | Minder dan 15% vrij op een volume |
| Gestopte Auto-services | `Win32_Service` (`StartMode='Auto'`) | Meer dan 0 onverwacht gestopte services |

## Stappenplan

Test eerst het ophalen van de belangrijkste gezondheidsmetrieken op de lokale server zodat je weet of alle CIM-aanroepen zonder fouten werken.

```powershell safe
$os = Get-CimInstance -ClassName Win32_OperatingSystem
$cpu = (Get-CimInstance -ClassName Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average
$gestopt = Get-CimInstance -ClassName Win32_Service -Filter "StartMode = 'Auto' AND State != 'Running'"

[PSCustomObject]@{
    Server          = $env:COMPUTERNAME
    UptimeDagen     = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalDays, 1)
    CpuGemPct       = [math]::Round($cpu, 1)
    VrijRamPct      = [math]::Round(($os.FreePhysicalMemory / $os.TotalVisibleMemorySize) * 100, 1)
    GestopteAutoSvc = ($gestopt | Measure-Object).Count
}
```

Sla daarna het volledige rapportagescript op in `C:\Scripts\ServerHealth-Rapport.ps1` en voer het uit. Het script negeert bekende Windows-services met vertraagde of getriggerde start (`sppsvc`, `gupdate`, `edgeupdate`) zodat alleen echte aandachtspunten worden geteld.

```powershell change admin
$servers = @("SRV-DC01.contoso.local", "SRV-FS01.contoso.local", "SRV-APP01.contoso.local")
$uitgeslotenServices = @("sppsvc", "RemoteRegistry", "edgeupdate", "MapsBroker")
$rapportPad = "C:\Reports\ServerHealth-$(Get-Date -Format 'yyyyMMdd').html"
New-Item -Path (Split-Path $rapportPad) -ItemType Directory -Force | Out-Null

$overzicht = foreach ($srv in $servers) {
    try {
        $sessie = New-CimSession -ComputerName $srv -ErrorAction Stop
        $os     = Get-CimInstance -CimSession $sessie -ClassName Win32_OperatingSystem
        $cpu    = (Get-CimInstance -CimSession $sessie -ClassName Win32_Processor | Measure-Object LoadPercentage -Average).Average
        $schijf = Get-CimInstance -CimSession $sessie -ClassName Win32_LogicalDisk -Filter "DriveType = 3" |
                  Sort-Object { $_.FreeSpace / $_.Size } |
                  Select-Object -First 1
        $gestopt = Get-CimInstance -CimSession $sessie -ClassName Win32_Service -Filter "StartMode = 'Auto' AND State != 'Running'" |
                   Where-Object { $_.Name -notin $uitgeslotenServices }

        $minSchijfPct = [math]::Round(($schijf.FreeSpace / $schijf.Size) * 100, 1)
        $vrijRamPct   = [math]::Round(($os.FreePhysicalMemory / $os.TotalVisibleMemorySize) * 100, 1)
        $aantalGestopt = ($gestopt | Measure-Object).Count

        $status = if ($minSchijfPct -lt 15 -or $vrijRamPct -lt 15 -or $aantalGestopt -gt 0) { "AANDACHT" } else { "OK" }

        [PSCustomObject]@{
            Server            = $srv
            Status            = $status
            UptimeDagen       = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalDays, 1)
            CpuPct            = [math]::Round($cpu, 1)
            VrijRamPct        = $vrijRamPct
            LaagsteSchijf     = "$($schijf.DeviceID) ($minSchijfPct% vrij)"
            GestopteServices  = $aantalGestopt
        }
    }
    catch {
        [PSCustomObject]@{
            Server            = $srv
            Status            = "ONBEREIKBAAR"
            UptimeDagen       = "-"
            CpuPct            = "-"
            VrijRamPct        = "-"
            LaagsteSchijf     = $_.Exception.Message
            GestopteServices  = "-"
        }
    }
    finally {
        if ($sessie) { Remove-CimSession -CimSession $sessie; $sessie = $null }
    }
}

$titel = "Dagelijks Servergezondheidsrapport - $(Get-Date -Format 'dd-MM-yyyy HH:mm')"
$overzicht | ConvertTo-Html -Title $titel -PreContent "Dagelijks overzicht gegenereerd op $env:COMPUTERNAME" |
    Set-Content -Path $rapportPad -Encoding UTF8
```

## Voorbeeld

Onderstaande tabeluitvoer toont de verzamelde objectgegevens voordat ze met `ConvertTo-Html` worden weggeschreven naar `C:\Reports\ServerHealth-20261209.html`.

```text output
Server                  Status   UptimeDagen CpuPct VrijRamPct LaagsteSchijf      GestopteServices
------                  ------   ----------- ------ ---------- -------------      ----------------
SRV-DC01.contoso.local  OK              14.2   12.0       62.4 C: (54.8% vrij)                   0
SRV-FS01.contoso.local  AANDACHT        14.2   18.5       48.1 D: (11.3% vrij)                   0
SRV-APP01.contoso.local OK               6.8   24.0       51.9 C: (68.2% vrij)                   0
```

## Veelvoorkomende fouten

- **Valse meldingen door trigger-start services:** Services zoals `sppsvc` (Software Protection) staan op `Auto` maar stoppen bewust wanneer ze niet nodig zijn. Filter bekende trigger-start services uit zodat het rapport betrouwbaar blijft.
- **CPU-meting is een momentopname:** `Win32_Processor.LoadPercentage` meet één enkel moment. Voor langdurige trendanalyse op drukke servers kun je beter `Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 5` gebruiken.
- **Onbereikbare server breekt het rapport af:** Zonder `try/catch` per server stopt het script bij de eerste uitgevallen host. Log onbereikbare servers expliciet met status `ONBEREIKBAAR` in de tabel.
- **Geen retentie op de rapportmap:** Ruim oude HTML-rapporten ouder dan 30 dagen automatisch op met `Get-ChildItem ... | Where-Object LastWriteTime -lt (Get-Date).AddDays(-30) | Remove-Item`.

## Controle achteraf

Controleer dat het HTML-bestand is aangemaakt, niet leeg is en alle doelservers bevat.

```powershell safe
$rapport = "C:\Reports\ServerHealth-$(Get-Date -Format 'yyyyMMdd').html"
Get-Item -Path $rapport | Select-Object Name, Length, LastWriteTime
Select-String -Path $rapport -Pattern "SRV-DC01|SRV-FS01|SRV-APP01" | Select-Object LineNumber, Line
```

Controleer dat `Length` groter is dan 0 bytes en dat elke doelserver uit de lijst in het gegenereerde HTML-rapport terugkomt.
