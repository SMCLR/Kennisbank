---
id: win-net-doh-dns-over-https-client
title: DNS over HTTPS (DoH) configureren en verifiëren op Windows 11
category: windows
subcategory: Netwerk op de client
description: Configureer versleutelde DNS-queries met DNS over HTTPS (DoH) op Windows 11 via PowerShell en controleer of DNS-verkeer daadwerkelijk versleuteld wordt verzonden.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, DNS, DoH]
tags: [doh, dns-over-https, add-dnsclientdohserveraddress, dns, privacy, versleuteling, windows-11, powershell, netsh]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-powershell-get-netadapter-dnsclient-beheer, dns-cache-legen-windows, win-net-nrpt-name-resolution-policy-table]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard verstuurt Windows DNS-aanvragen onversleuteld via UDP-poort 53, waardoor netwerkapparatuur op openbare of onbetrouwbare netwerken kan meelezen welke domeinen een werkstation opvraagt. Met DNS over HTTPS (DoH) op Windows 11 versleutel je DNS-verkeer via HTTPS (TCP-poort 443) naar bekende of eigen DoH-resolvers. Via PowerShell kun je DoH-templates centraal registreren, afdwingen per netwerkadapter en betrouwbaar verifiëren.

## Belangrijkste onderdelen en parameters

Windows 11 beheert bekende DoH-servers in een lokale lijst en koppelt deze automatisch of handmatig aan de geconfigureerde DNS-serveradressen van een netwerkinterface.

| Onderdeel | Cmdlet of commando | Functie |
| --- | --- | --- |
| Bekende DoH-servers tonen | `Get-DnsClientDohServerAddress` | Toont alle geregistreerde DoH-serveradressen en bijbehorende templates |
| DoH-server toevoegen | `Add-DnsClientDohServerAddress` | Registreert een nieuw IP-adres met DoH-URL, fallback- en upgradebeleid |
| `-DohTemplate` | `Add-DnsClientDohServerAddress` | Volledige HTTPS-URL van de DoH-resolver, zoals `https://dns.quad9.net/dns-query` |
| `-AllowFallbackToUdp` | `Add-DnsClientDohServerAddress` | Bepaalt met `$true` of `$false` of terugval naar onversleutelde UDP 53 is toegestaan |
| `-AutoUpgrade` | `Add-DnsClientDohServerAddress` | Schakelt DoH automatisch in zodra dit IP-adres als DNS-server wordt ingesteld |
| Versleutelingstatus tonen | `netsh dns show encryption` | Toont per server of DoH actief is en of UDP-fallback is geblokkeerd |

## Stappenplan en commando's

Bekijk eerst welke DoH-servers Windows 11 standaard kent (zoals Cloudflare, Google en Quad9) en welke DNS-servers nu op de actieve adapter staan.

```powershell safe
# Geregistreerde DoH-servers op Windows 11 bekijken
Get-DnsClientDohServerAddress | Format-Table ServerAddress, DohTemplate, AllowFallbackToUdp, AutoUpgrade -AutoSize

# Huidige DNS-servers van actieve IPv4-adapters tonen
Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.ServerAddresses } |
    Format-Table InterfaceAlias, ServerAddresses -AutoSize
```

Registreer vervolgens een eigen of aanvullende DoH-resolver (bijvoorbeeld Quad9 of een interne DoH-server) en stel deze in op de gewenste netwerkadapter. Voor beheerwijzigingen heb je een verhoogde PowerShell-sessie nodig.

```powershell change admin
# Nieuwe DoH-server registreren zonder terugval naar onversleutelde UDP
Add-DnsClientDohServerAddress -ServerAddress "9.9.9.9" `
    -DohTemplate "https://dns.quad9.net/dns-query" `
    -AllowFallbackToUdp $false `
    -AutoUpgrade $true

# DNS-server op de netwerkadapter instellen zodat AutoUpgrade DoH activeert
Set-DnsClientServerAddress -InterfaceAlias "Wi-Fi" -ServerAddresses ("9.9.9.9", "149.112.112.112")
```

Wil je een bestaande DoH-registratie aanpassen, bijvoorbeeld om `AllowFallbackToUdp` uit te schakelen op een standaard bekende server zoals `1.1.1.1`, gebruik dan `Set-DnsClientDohServerAddress`.

```powershell change admin
# Bestaande DoH-server strikt instellen zonder UDP-fallback
Set-DnsClientDohServerAddress -ServerAddress "1.1.1.1" -AllowFallbackToUdp $false -AutoUpgrade $true
```

## Voorbeeld

Onderstaande uitvoer toont de geregistreerde DoH-servers na het toevoegen van Quad9 en het strikt uitschakelen van UDP-fallback.

```text output
ServerAddress   DohTemplate                         AllowFallbackToUdp AutoUpgrade
-------------   -----------                         ------------------ -----------
1.1.1.1         https://cloudflare-dns.com/dns-query              False        True
8.8.8.8         https://dns.google/dns-query                      False        True
9.9.9.9         https://dns.quad9.net/dns-query                   False        True
149.112.112.112 https://dns.quad9.net/dns-query                   False        True
```

Zowel `AllowFallbackToUdp` als `AutoUpgrade` staan nu zoals gewenst ingesteld, waardoor Windows 11 voor `9.9.9.9` uitsluitend versleutelde DoH-queries verstuurt.

## Veelvoorkomende fouten

- **Cmdlet niet gevonden op Windows 10**: `Add-DnsClientDohServerAddress` bestaat alleen op Windows 11 en Windows Server 2022 of nieuwer; op Windows 10 is native OS-brede DoH niet via deze cmdlets beschikbaar.
- **Interne bedrijfsdomeinen niet meer bereikbaar**: wanneer je publieke DoH-servers instelt op een zakelijk werkstation zonder split-DNS of NRPT-regels, kunnen interne domeinen zoals `*.bedrijf.local` niet meer worden opgelost.
- **Captive portals werken niet met strenge DoH**: op hotel- of gastnetwerken blokkeert een captive portal vaak HTTPS-verkeer totdat je bent ingelogd. Met `-AllowFallbackToUdp $false` kan de inlogpagina dan niet worden opgelost.
- **Typefout in de DoH-template URL**: een ontbrekend pad zoals `/dns-query` zorgt ervoor dat de DoH-verbinding stilzwijgend faalt en DNS-aanvragen een time-out geven als UDP-fallback uit staat.

## Controle achteraf

Controleer met `netsh dns show encryption` de actieve DoH-configuratie en test daarna een naamresolutie met `Resolve-DnsName`.

```powershell safe
# Versleutelingsbeleid per DNS-server controleren
netsh dns show encryption

# DNS-resolutie testen via de geconfigureerde resolver
Resolve-DnsName -Name "learn.microsoft.com" -Type A
```

---
id: win-net-nrpt-name-resolution-policy-table
title: Name Resolution Policy Table (NRPT) inspecteren bij VPN en split-DNS
category: windows
subcategory: Netwerk op de client
description: Analyseer de Name Resolution Policy Table (NRPT) met PowerShell om vast te stellen waarom DNS-aanvragen bij VPN-verbindingen en split-DNS naar de verkeerde DNS-server gaan.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, DNS, VPN]
tags: [nrpt, split-dns, vpn, get-dnsclientnrptpolicy, get-dnsclientnrptrule, dns, naamresolutie, troubleshooting, powershell]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-vpn-client-problemen-diagnose, dns-cache-legen-windows, win-net-vpn-powershell-add-vpnconnection, win-net-doh-dns-over-https-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij zakelijke VPN-verbindingen zoals Always On VPN, DirectAccess of split-tunnel VPN's bepaalt de Name Resolution Policy Table (NRPT) welke DNS-server Windows gebruikt voor specifieke domeinen. Wanneer interne applicaties via VPN onbereikbaar zijn of juist publieke websites traag oplossen, ligt de oorzaak vaak in ontbrekende, conflicterende of achtergebleven NRPT-regels. Met de `DnsClientNrpt`-cmdlets inspecteer je direct het effectieve DNS-routeringsbeleid op de client.

## Belangrijkste onderdelen en parameters

De Windows DNS Client-service controleert bij elke DNS-query eerst of de gevraagde domeinnaam overeenkomt met een regel in de NRPT, nog voordat de standaard DNS-servers van de netwerkadapter worden gebruikt.

| Cmdlet | Bron van regels | Functie |
| --- | --- | --- |
| `Get-DnsClientNrptPolicy` | Lokaal en GPO gecombineerd | Toont het effectieve NRPT-beleid dat de DNS-client daadwerkelijk toepast |
| `Get-DnsClientNrptPolicy -Effective` | Volledig samengevoegd | Dwingt weergave van het actieve beleid over alle namespaces heen af |
| `Get-DnsClientNrptRule` | Lokale configuratie / VPN | Toont lokaal gedefinieerde NRPT-regels met `Name` (GUID) en `Namespace` |
| `Get-DnsClientNrptGlobal` | Globale instellingen | Toont algemene NRPT-opties zoals `EnableDAForAllNetworks` en `QueryPolicy` |
| `Add-DnsClientNrptRule` | Lokaal (admin) | Voegt handmatig een NRPT-regel toe voor een specifieke namespace |
| `Remove-DnsClientNrptRule` | Lokaal (admin) | Verwijdert een achtergebleven of foutieve lokale NRPT-regel op basis van GUID |

## Stappenplan en commando's

Inspecteer eerst het effectieve NRPT-beleid en alle individuele lokale regels om te zien welke domeinen naar interne VPN-DNS-servers worden gestuurd.

```powershell safe
# Effectieve NRPT-beleidsregels bekijken
Get-DnsClientNrptPolicy -Effective | Format-List Namespace, NameServers, DirectAccessEnabled, Comment

# Lokale NRPT-regels inclusief regel-ID (Name) tonen
Get-DnsClientNrptRule | Format-Table Name, Namespace, NameServers, Comment -AutoSize
```

Controleer ook het register als je wilt achterhalen of een regel afkomstig is uit een Groepsbeleidsobject (GPO) of lokaal door een VPN-client is aangemaakt.

```powershell safe
# GPO- en lokale NRPT-sleutels in het register controleren
Get-ChildItem -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient\DnsPolicyConfig" -ErrorAction SilentlyContinue
Get-ChildItem -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters\DnsPolicyConfig" -ErrorAction SilentlyContinue
```

Moet je voor een test of tijdelijke workaround een split-DNS-regel toevoegen of een achtergebleven VPN-regel opschonen, voer dan onderstaande beheercommando's uit.

```powershell change admin
# Tijdelijke NRPT-regel toevoegen voor het interne domein .bedrijf.local
Add-DnsClientNrptRule -Namespace ".bedrijf.local" -NameServers "10.20.0.10" -Comment "VPN split-DNS intern"

# Achtergebleven lokale NRPT-regel verwijderen op basis van de GUID uit Get-DnsClientNrptRule
Remove-DnsClientNrptRule -Name "{a1b2c3d4-1111-2222-3333-444455556666}" -Force
```

## Voorbeeld

Hieronder zie je een typische uitvoer van `Get-DnsClientNrptPolicy -Effective` op een laptop met een actieve split-tunnel VPN-verbinding.

```text output
Namespace           : .bedrijf.local
NameServers         : {10.20.0.10, 10.20.0.11}
DirectAccessEnabled : False
Comment             : VPN-profiel Zakelijk

Namespace           : .intern.bedrijf.nl
NameServers         : {10.20.0.10}
DirectAccessEnabled : False
Comment             : VPN-profiel Zakelijk
```

Alle queries die eindigen op `.bedrijf.local` of `.intern.bedrijf.nl` gaan nu rechtstreeks naar de interne DNS-servers `10.20.0.10` en `10.20.0.11`, terwijl alle overige internetdomeinen via de lokale DNS-resolver van het thuis- of kantoornetwerk lopen.

## Veelvoorkomende fouten

- **Ontbrekende leidende punt in de namespace**: `.bedrijf.local` matcht alle subdomeinen (zoals `intranet.bedrijf.local`), terwijl `bedrijf.local` zonder punt alleen de exacte hostnaam matcht.
- **Achtergebleven NRPT-regels na een gecrashte VPN-client**: wanneer een VPN-verbinding onverwacht afbreekt, blijven dynamische NRPT-regels soms actief. Interne DNS-servers zijn dan onbereikbaar, waardoor interne domeinen blijven hangen tot je de VPN opnieuw verbindt of de regel verwijdert.
- **Dubbele of conflicterende GPO-regels**: een NRPT-regel uit Groepsbeleid heeft voorrang boven lokale instellingen. Wijzigingen met `Remove-DnsClientNrptRule` werken niet op GPO-regels en keren na `gpupdate` terug.
- **Testen met `nslookup` in plaats van `Resolve-DnsName`**: `nslookup` negeert de Windows DNS Client-service en daarmee ook de NRPT volledig. Gebruik altijd `Resolve-DnsName` om NRPT-gedrag realistisch te testen.

## Controle achteraf

Leeg de DNS-cache en controleer met `Resolve-DnsName` of zowel een intern domein als een extern domein via de juiste DNS-server worden opgelost.

```powershell safe
# Lokale DNS-cache legen en interne + externe naamresolutie verifiëren
Clear-DnsClientCache
Resolve-DnsName -Name "intranet.bedrijf.local" -Type A
Resolve-DnsName -Name "www.microsoft.com" -Type A
```

---
id: win-net-interface-metric-volgorde-adapters
title: Netwerkadapter-prioriteit (InterfaceMetric) instellen voor Ethernet en Wi-Fi
category: windows
subcategory: Netwerk op de client
description: Stel de InterfaceMetric van netwerkadapters in met PowerShell zodat een bedrade Ethernet-verbinding op laptops en dockingstations altijd voorrang krijgt boven Wi-Fi.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Netwerk]
tags: [interfacemetric, netwerkadapter, ethernet, wifi, routing, set-netipinterface, get-netroute, prioriteit, dockingstation]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-powershell-get-netadapter-dnsclient-beheer, ipconfig-ip-configuratie, win-net-8021x-wired-autoconfig-dot3svc]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Laptops op een USB-C-dockingstation zijn vaak tegelijkertijd verbonden met zowel gigabit Ethernet als Wi-Fi. Hoewel Windows automatisch een metriek berekent op basis van de verbindingssnelheid, kan een snelle Wi-Fi 6-verbinding dezelfde of zelfs een lagere automatische metriek krijgen dan een 1 Gbps Ethernet-adapter. Daardoor loopt zakelijk verkeer onbedoeld via Wi-Fi. Door handmatig een lagere `InterfaceMetric` in te stellen op Ethernet dwing je af dat bedraad verkeer altijd voorrang krijgt.

## Belangrijkste onderdelen en parameters

Windows kiest voor uitgaand netwerkverkeer de route met de laagste totale metriek. Die totale metriek is de optelsom van de `RouteMetric` en de `InterfaceMetric`.

| Onderdeel | Cmdlet | Betekenis |
| --- | --- | --- |
| `InterfaceIndex` | `Get-NetIPInterface` | Unieke numerieke ID van de netwerkinterface |
| `InterfaceMetric` | `Get-NetIPInterface` | Prioriteitswaarde van de adapter; een lager getal betekent hogere prioriteit |
| `AutomaticMetric` | `Set-NetIPInterface` | Bepaalt of Windows de metriek zelf berekent (`Enabled`) of handmatig gebruikt (`Disabled`) |
| `RouteMetric` | `Get-NetRoute` | Metriek van de route zelf, opgeteld bij `InterfaceMetric` voor de eindkeuze |
| `AddressFamily` | `Get-NetIPInterface` | Onderscheidt IPv4 en IPv6; beide protocollen hebben een eigen metriek |

## Stappenplan en commando's

Bekijk eerst alle verbonden IPv4-interfaces, hun huidige metriek en de actieve standaardroutes (`0.0.0.0/0`).

```powershell safe
# Huidige InterfaceMetric van verbonden IPv4-adapters bekijken
Get-NetIPInterface -AddressFamily IPv4 | Where-Object { $_.ConnectionState -eq "Connected" } |
    Sort-Object InterfaceMetric |
    Format-Table InterfaceIndex, InterfaceAlias, AutomaticMetric, InterfaceMetric -AutoSize

# Actieve standaardroutes en totale metriek inspecteren
Get-NetRoute -DestinationPrefix "0.0.0.0/0" |
    Select-Object InterfaceIndex, InterfaceAlias, NextHop, RouteMetric, InterfaceMetric,
        @{Name="TotaleMetriek"; Expression={$_.RouteMetric + $_.InterfaceMetric}} |
    Sort-Object TotaleMetriek | Format-Table -AutoSize
```

Stel daarna handmatig een lage metriek (bijvoorbeeld `10`) in op de Ethernet-adapter en een hogere metriek (bijvoorbeeld `50`) op de Wi-Fi-adapter. Pas dit voor zowel IPv4 als IPv6 aan als beide actief zijn in het netwerk.

```powershell change admin
# Ethernet hogere prioriteit geven (lagere metriek) voor IPv4 en IPv6
Set-NetIPInterface -InterfaceAlias "Ethernet" -AddressFamily IPv4 -InterfaceMetric 10
Set-NetIPInterface -InterfaceAlias "Ethernet" -AddressFamily IPv6 -InterfaceMetric 10

# Wi-Fi lagere prioriteit geven (hogere metriek) voor IPv4 en IPv6
Set-NetIPInterface -InterfaceAlias "Wi-Fi" -AddressFamily IPv4 -InterfaceMetric 50
Set-NetIPInterface -InterfaceAlias "Wi-Fi" -AddressFamily IPv6 -InterfaceMetric 50
```

Wil je de handmatige instelling later terugdraaien naar het standaardgedrag van Windows, schakel dan `AutomaticMetric` weer in.

```powershell change admin
# Terugzetten naar automatische metriekberekening door Windows
Set-NetIPInterface -InterfaceAlias "Ethernet" -AddressFamily IPv4 -AutomaticMetric Enabled
Set-NetIPInterface -InterfaceAlias "Wi-Fi" -AddressFamily IPv4 -AutomaticMetric Enabled
```

## Voorbeeld

Na het aanpassen van de metrieken toont `Get-NetRoute` duidelijk dat Ethernet nu de laagste totale metriek heeft en daarmee als eerste wordt gekozen.

```text output
InterfaceIndex InterfaceAlias NextHop     RouteMetric InterfaceMetric TotaleMetriek
-------------- -------------- -------     ----------- --------------- -------------
            12 Ethernet       10.10.20.1            0              10            10
             7 Wi-Fi          10.10.30.1            0              50            50
```

Zodra de laptop uit het dockingstation wordt gehaald, verdwijnt de route van `Ethernet` automatisch en neemt `Wi-Fi` het verkeer zonder onderbreking over.

## Veelvoorkomende fouten

- **Verkeerde waarde-interpretatie**: een hoger getal betekent een lagere prioriteit. Wie Ethernet op `100` zet en Wi-Fi op `10`, bereikt precies het tegenovergestelde effect.
- **Alleen IPv4 aanpassen op een dual-stack netwerk**: wanneer het bedrijfsnetwerk ook IPv6 gebruikt en je alleen IPv4 wijzigt, blijft IPv6-verkeer mogelijk alsnog via Wi-Fi lopen.
- **Verkeerde adapternaam bij USB-dockingstations**: een USB-C-dock krijgt vaak namen als `Ethernet 2` of `Ethernet 3`. Controleer altijd eerst de exacte `InterfaceAlias` of gebruik `-InterfaceIndex`.
- **Verwachten dat bestaande TCP-sessies direct verhuizen**: lopende verbindingen (zoals een actieve RDP- of Teams-sessie) blijven vaak op de oude interface hangen totdat de sessie opnieuw wordt opgebouwd of de Wi-Fi-verbinding kort wordt verbroken.

## Controle achteraf

Controleer met `Find-NetRoute` welke interface Windows daadwerkelijk kiest voor verkeer naar een interne server of extern IP-adres.

```powershell safe
# Verifiëren welke adapter wordt gekozen voor uitgaand verkeer
Find-NetRoute -RemoteIPAddress "1.1.1.1" | Select-Object InterfaceAlias, NextHop, RouteMetric
```

---
id: win-net-8021x-wired-autoconfig-dot3svc
title: Bedrade 802.1X-authenticatie en dot3svc-service configureren en diagnosticeren
category: windows
subcategory: Netwerk op de client
description: Activeer de Wired AutoConfig-service (dot3svc) op Windows-clients, inspecteer bedrade 802.1X-profielen met netsh lan en analyseer authenticatiefouten in het gebeurtenislogboek.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, 802.1X, Netwerk]
tags: [802.1x, dot3svc, wired-autoconfig, netsh-lan, nac, radius, eap-tls, ethernet, authenticatie, troubleshooting]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-net-interface-metric-volgorde-adapters, windows-powershell-get-netadapter-dnsclient-beheer, ipconfig-ip-configuratie]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In zakelijke netwerken met Network Access Control (NAC) vereisen switchpoorten vaak bedrade IEEE 802.1X-authenticatie voordat een werkstation toegang krijgt tot het juiste VLAN. Op een standaard Windows-installatie staat de benodigde service `dot3svc` (Wired AutoConfig) echter op handmatig en niet gestart. Zonder deze service ontbreekt zelfs het tabblad Authenticatie bij de Ethernet-adapter. Met PowerShell en `netsh lan` schakel je de service in, controleer je het 802.1X-profiel en spoor je RADIUS- of certificaatfouten op.

## Belangrijkste onderdelen en parameters

Bedrade 802.1X-authenticatie op Windows steunt op de `dot3svc`-service, de `netsh lan`-context en het specifieke gebeurtenislogboek voor bedrade authenticatie.

| Onderdeel | Commando of pad | Functie |
| --- | --- | --- |
| `dot3svc` | `Get-Service dot3svc` | Windows-service Wired AutoConfig die 802.1X op Ethernet-adapters afhandelt |
| `netsh lan show interfaces` | `cmd` / `powershell` | Toont per bedrade adapter de 802.1X-status, EAP-methode en authenticatieresultaat |
| `netsh lan show profiles` | `cmd` / `powershell` | Lijst alle toegepaste bedrade 802.1X-profielen (vaak uit GPO of Intune) |
| `netsh lan reconnect` | `cmd` / `powershell` | Forceert een nieuwe 802.1X-authenticatiepoging op een specifieke interface |
| Gebeurtenislogboek | `Microsoft-Windows-Wired-AutoConfig/Operational` | Bevat gedetailleerde Event ID's over geslaagde en mislukte EAP-onderhandelingen |

## Stappenplan en commando's

Controleer eerst of de `dot3svc`-service actief is en zet deze op automatisch starten als hij is gestopt.

```powershell change admin
# Status van Wired AutoConfig (dot3svc) controleren en automatisch starten instellen
Get-Service -Name dot3svc | Format-Table Name, Status, StartType -AutoSize
Set-Service -Name dot3svc -StartupType Automatic
Start-Service -Name dot3svc
```

Inspecteer vervolgens de actieve 802.1X-status en de aanwezige profielen met `netsh lan`.

```cmd safe
netsh lan show interfaces
netsh lan show profiles
netsh lan show settings
```

Lukt de authenticatie niet of komt het werkstation in een gast- of quarantaine-VLAN terecht, lees dan de meest recente meldingen uit het `Wired-AutoConfig`-logboek en forceer zo nodig een nieuwe poging.

```powershell safe
# Laatste 15 gebeurtenissen uit het Wired-AutoConfig logboek ophalen
Get-WinEvent -LogName "Microsoft-Windows-Wired-AutoConfig/Operational" -MaxEvents 15 |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```

```cmd admin
netsh lan reconnect interface="Ethernet"
```

## Voorbeeld

Hieronder zie je een fragment van `netsh lan show interfaces` op een werkstation waar computerauthenticatie via EAP-TLS succesvol is afgerond.

```text output
There is 1 interface on the system:

    Name             : Ethernet
    Description      : Intel(R) Ethernet Connection (14) I219-LM
    GUID             : 3b7c8d10-4f2a-4c91-9e12-8a7b6c5d4e3f
    Physical Address : A4-BB-6D-12-34-56
    State            : Connected. Authentication succeeded.
    EAP State        : Authentication Succeeded
    Auth Mode        : Computer Only
```

De melding `State : Connected. Authentication succeeded.` bevestigt dat de switchpoort de client via de RADIUS-server heeft geaccepteerd.

## Veelvoorkomende fouten

- **`dot3svc` staat niet op Automatisch**: zonder gestarte `dot3svc` negeert Windows EAPOL-verzoeken van de switch en blijft de poort hangen in de niet-geauthenticeerde status of valt terug op een gast-VLAN.
- **Verlopen of ontbrekend computercertificaat bij EAP-TLS**: bij certificaatgebaseerde 802.1X mislukt de authenticatie direct als het machinecertificaat in `Cert:\LocalMachine\My` is verlopen of het vertrouwde root-CA-certificaat van de RADIUS-server ontbreekt.
- **Onjuiste servernaamvalidatie in het 802.1X-profiel**: als het profiel een NPS- of RADIUS-servernaam verwacht die niet overeenkomt met het servercertificaat, wijst de client de verbinding af met foutmeldingen in het `Wired-AutoConfig`-logboek.
- **USB-C-dock zonder MAC-passthrough of profielkoppeling**: een nieuw dockingstation introduceert een andere netwerkadapter; als het 802.1X-profiel niet via GPO of Intune op alle bedrade interfaces wordt toegepast, authenticeert het dock niet.

## Controle achteraf

Controleer na het starten van `dot3svc` of na een `reconnect` of het werkstation een geldig zakelijk IP-adres uit het juiste VLAN heeft ontvangen en of `netsh lan show interfaces` een geslaagde authenticatie meldt.

```powershell safe
# Authenticatiestatus en ontvangen IPv4-adres verifiëren
netsh lan show interfaces
Get-NetIPAddress -InterfaceAlias "Ethernet" -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

---
id: win-net-wifi-wlan-report-html-analyseren
title: Wi-Fi-verbindingsrapport genereren en analyseren met wlanreport
category: windows
subcategory: Netwerk op de client
description: Genereer met netsh wlan show wlanreport een interactief HTML-rapport op Windows 10 en 11 om Wi-Fi-disconnects, roaminggedrag en driverfouten gestructureerd te analyseren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Wi-Fi, Netwerk, CMD]
tags: [wlanreport, netsh-wlan, wifi, roaming, disconnects, troubleshooting, html-rapport, draadloos, wlan-autoconfig]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-netsh-wlan-interface, windows-powershell-get-netadapter-dnsclient-beheer, win-net-interface-metric-volgorde-adapters]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klachten over wegvallende Wi-Fi, slecht roaminggedrag tussen access points of korte onderbrekingen tijdens videobellen zijn lastig te reproduceren op het moment dat je naast de gebruiker staat. Windows beschikt over een ingebouwde rapportagetool (`netsh wlan show wlanreport`) die automatisch de afgelopen dagen aan Wi-Fi-gebeurtenissen, slaapstanden, driverstatussen en verbrekingsredenen bundelt in één overzichtelijk HTML-rapport.

## Belangrijkste onderdelen en parameters

Het gegenereerde rapport wordt opgeslagen in `C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html` en combineert gegevens uit meerdere Windows-logboeken en `netsh`-commando's.

| Rapportonderdeel | Inhoud | Waar let je op bij storingen |
| --- | --- | --- |
| Wi-Fi Summary Chart | Tijdlijn met verbindingen, disconnects, slaapstand en fouten | Patronen rond specifieke tijdstippen, wake-from-sleep of rode foutmarkeringen |
| Network Adapters | Driverversie, PNP-ID en datum van de Wi-Fi-adapter | Verouderde Wi-Fi-drivers die bekende roaming- of 6 GHz-problemen hebben |
| Session Success/Failures | Overzicht van geslaagde en mislukte verbindingspogingen | Herhaalde 802.1X-, WPA2/WPA3- of DHCP-fouten |
| Disconnect Reasons | Exacte reden waarom Windows of het access point verbrak | Onderscheid tussen gebruikersactie, slaapstand, signaalverlies of deauthenticatie |
| Wireless Sessions | Gedetailleerde lijst per sessie met BSSID, kanaal en foutcodes | Frequent wisselen tussen access points (ping-pong roaming) of laag signaal |

## Stappenplan en commando's

Genereer het rapport vanuit een verhoogde opdrachtprompt of PowerShell-sessie. Standaard kijkt Windows 3 dagen terug; met `duration` kun je dit uitbreiden (bijvoorbeeld tot 7 of 14 dagen).

```cmd admin
netsh wlan show wlanreport duration=7
```

Open het HTML-rapport direct vanuit PowerShell in de standaardbrowser of kopieer het bestand naar een gedeelde map voor verdere analyse.

```powershell safe
# Gegenereerd WLAN-rapport openen in de standaardbrowser
$rapport = "C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html"
if (Test-Path $rapport) {
    Start-Process $rapport
}
```

Wil je naast het HTML-rapport ook snel de actuele signaalsterkte, het verbonden kanaal en de BSSID controleren, gebruik dan `netsh wlan show interfaces`.

```cmd safe
netsh wlan show interfaces
```

## Voorbeeld

Onderstaande uitvoer verschijnt bij het genereren van het WLAN-rapport met een terugblik van 7 dagen.

```text output
Querying system information...
Querying event logs...
Writing report to: C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html

Report written to: C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html
```

In het geopende HTML-rapport klik je in de **Wi-Fi Summary Chart** op een rode foutmarkering of blauwe sessiebalk om direct naar de bijbehorende sessiedetails en exacte `Disconnect Reason` te springen.

## Veelvoorkomende fouten

- **Commando zonder beheerrechten uitvoeren**: zonder verhoogde rechten kan `netsh wlan show wlanreport` geen volledige gebeurtenislogboeken uitlezen en faalt het genereren met een toegangsweigering.
- **Verkeerde tijdsduur gebruiken**: standaard toont het rapport alleen de laatste 3 dagen. Als een gebruiker meldt dat het probleem vorige week speelde, geef je expliciet `duration=14` mee.
- **Disconnects door slaapstand aanzien voor storing**: in de tijdlijn lijken overgangen naar Modern Standby of slaapstand soms op uitval. Controleer altijd of het icoon in de grafiek een slaapstand aangeeft voordat je de oorzaak bij het Wi-Fi-netwerk zoekt.
- **Geen aandacht voor de driverdatum**: veel roaming- en disconnect-problemen op zakelijke laptops worden veroorzaakt door een verouderde Intel- of Realtek-Wi-Fi-driver in plaats van door het access point.

## Controle achteraf

Na het bijwerken van de Wi-Fi-driver of het aanpassen van roaming-instellingen controleer je in het `WLAN-AutoConfig`-logboek of recente disconnects zijn verdwenen en genereer je na een dag testen een nieuw rapport ter vergelijking.

```powershell safe
# Recente waarschuwingen en fouten uit WLAN-AutoConfig controleren
Get-WinEvent -LogName "Microsoft-Windows-WLAN-AutoConfig/Operational" -MaxEvents 20 |
    Where-Object { $_.LevelDisplayName -in @("Warning", "Error") } |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```

---
id: win-net-pktmon-client-verkeer-analyseren
title: Netwerkpakketten vastleggen en omzetten naar pcapng met pktmon
category: windows
subcategory: Netwerk op de client
description: Leg gericht netwerkpakketten vast op Windows 10 en 11 met de ingebouwde tool pktmon en converteer de opname direct naar een .pcapng-bestand voor analyse in Wireshark.
kind: command
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Netwerk, CMD, Wireshark]
tags: [pktmon, packet-capture, pcapng, etl2pcap, netwerkverkeer, wireshark, troubleshooting, filters, windows-11]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-netsh-trace-netwerkpakketten-opnemen, windows-powershell-test-netconnection-client-diagnose, win-net-smb-client-signing-encryptie-status]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op beheerde zakelijke werkstations is het vaak niet toegestaan of wenselijk om Wireshark en Npcap te installeren voor een eenmalige netwerkstoring. Windows 10 (vanaf versie 2004) en Windows 11 beschikken standaard over `pktmon` (Packet Monitor). Daarmee leg je zonder extra software netwerkpakketten vast met gerichte filters, inspecteer je waar pakketten eventueel worden gedropt en zet je het resultaat rechtstreeks om naar een `.pcapng`-bestand voor analyse op een beheerwerkstation.

## Belangrijkste onderdelen en parameters

`pktmon` werkt met filters, opname-instellingen en conversiecommando's. Gebruik altijd gerichte filters om de bestandsgrootte beperkt te houden.

| Commando of optie | Functie |
| --- | --- |
| `pktmon filter add <naam>` | Voegt een pakketfilter toe op IP (`-i`), poort (`-p`) of protocol (`-t TCP/UDP/ICMP`) |
| `pktmon filter list` | Toont alle momenteel geconfigureerde pakketfilters |
| `pktmon filter remove` | Verwijdert alle ingestelde filters voor een schone start |
| `pktmon start --capture` | Start de pakketopname in de achtergrond |
| `--comp nics` | Beperkt de opname tot fysieke en virtuele netwerkadapters (minder ruis) |
| `--pkt-size 0` | Legt volledige pakketten vast in plaats van alleen de eerste 128 bytes |
| `pktmon stop` | Stopt de actieve opname en sluit het `.etl`-bestand netjes af |
| `pktmon etl2pcap` | Converteert een `.etl`-opname rechtstreeks naar `.pcapng`-formaat voor Wireshark |

## Stappenplan en commando's

Verwijder eerst eventuele oude filters en stel een gericht filter in, bijvoorbeeld voor HTTPS- en DNS-verkeer richting een specifieke server. Voer `pktmon` altijd uit in een verhoogde opdrachtprompt of PowerShell-sessie.

```cmd admin
pktmon filter remove
pktmon filter add HTTPS-Server -i 10.20.0.50 -t TCP -p 443
pktmon filter add DNS-Verkeer -t UDP -p 53
pktmon filter list
```

Start de pakketopname met volledige pakketgrootte (`--pkt-size 0`), reproduceer het netwerkprobleem en stop de opname daarna direct.

```cmd admin
pktmon start --capture --comp nics --pkt-size 0 --file-name C:\Temp\client-trace.etl
```

Nadat het probleem is gereproduceerd, stop je de opname en converteer je het `.etl`-bestand naar `.pcapng`.

```cmd admin
pktmon stop
pktmon etl2pcap C:\Temp\client-trace.etl --out C:\Temp\client-trace.pcapng
```

Wil je ook zien of Windows-onderdelen (zoals de firewall of filterdrivers) pakketten hebben gedropt, gebruik dan `--comp all` of bekijk de tellers met `pktmon counters`.

```cmd admin
pktmon counters
```

## Voorbeeld

Hieronder zie je de uitvoer van het stoppen van een opname en het converteren naar een `.pcapng`-bestand.

```text output
Events formatted:      1428
Formatted file:        C:\Temp\client-trace.pcapng
Max file size:         512 MB
```

Het bestand `C:\Temp\client-trace.pcapng` kun je direct openen in Wireshark om TLS-handshakes, TCP-retransmissions of DNS-foutcodes op pakketniveau te onderzoeken.

## Veelvoorkomende fouten

- **Vergeten `--pkt-size 0` op te geven**: standaard legt `pktmon` alleen de eerste 128 bytes per pakket vast. Daardoor zijn hogere protocollen zoals SMB, HTTP-headers of TLS-certificaten in Wireshark afgekapt.
- **Opname vergeten te stoppen**: een lopende `pktmon`-sessie blijft schrijven totdat de maximale bestandsgrootte is bereikt of het systeem herstart. Controleer altijd met `pktmon status` of de opname is gestopt.
- **Oude filters laten staan**: filters blijven bewaard tussen sessies. Als je bij een volgende storing geen pakketten ziet, staan er vaak nog oude filters actief. Begin daarom altijd met `pktmon filter remove`.
- **Doelmap bestaat niet**: wanneer `C:\Temp` nog niet bestaat, mislukt `pktmon start` met een bestandsfout. Maak de map vooraf aan of gebruik een bestaande map.

## Controle achteraf

Controleer of de `pktmon`-opname volledig is gestopt, ruim de tijdelijke filters op en verifieer dat het `.pcapng`-bestand is aangemaakt en gevuld.

```powershell safe
# Controleren of pktmon gestopt is en bestandsgrootte van pcapng verifiëren
pktmon status
Get-Item -Path "C:\Temp\client-trace.pcapng" | Select-Object Name, Length, LastWriteTime
```

---
id: win-net-smb-client-signing-encryptie-status
title: SMB-clientinstellingen voor dialect, signing en encryptie controleren
category: windows
subcategory: Netwerk op de client
description: Controleer op Windows 10 en 11 de actieve SMB-clientconfiguratie, het gebruikte SMB-dialect (zoals 3.1.1), SMB-signing, encryptie en multichannel met PowerShell.
kind: reference
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, SMB, Beveiliging]
tags: [smb, smb3, signing, encryptie, multichannel, get-smbclientconfiguration, get-smbconnection, shares, windows-11]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-powershell-get-smbconnection-share-diagnose, windows-powershell-test-netconnection-client-diagnose, win-net-pktmon-client-verkeer-analyseren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows 11-werkstation geen verbinding meer kan maken met een oudere NAS of bestandsserver, of wanneer je wilt aantonen dat bestandsverkeer voldoet aan beveiligingseisen, moet je de SMB-clientinstellingen precies kunnen uitlezen. Sinds Windows 11 24H2 vereist Microsoft standaard SMB-signing en zijn onveilige gast-aanmeldingen uitgeschakeld. Met `Get-SmbClientConfiguration` en `Get-SmbConnection` controleer je direct welke beveiligingsopties zijn afgedwongen en welk SMB-dialect actief wordt gebruikt.

## Belangrijkste onderdelen en parameters

De SMB-client op Windows kent beleidsinstellingen op clientniveau en werkelijke eigenschappen per actieve sessie naar een bestandsserver.

| Eigenschap of cmdlet | Locatie | Betekenis |
| --- | --- | --- |
| `RequireSecuritySignature` | `Get-SmbClientConfiguration` | Dwingt SMB-signing af voor elke uitgaande SMB-verbinding (`True`/`False`) |
| `EnableSecuritySignature` | `Get-SmbClientConfiguration` | Staat SMB-signing toe wanneer de server hierom vraagt |
| `EnableInsecureGuestLogons` | `Get-SmbClientConfiguration` | Bepaalt of niet-geauthenticeerde gasttoegang tot shares is toegestaan (standaard `False`) |
| `EnableMultiChannel` | `Get-SmbClientConfiguration` | Schakelt SMB Multichannel in voor hogere doorvoer en fouttolerantie |
| `Dialect` | `Get-SmbConnection` | Toont het onderhandelde SMB-dialect, zoals `3.1.1`, `3.0.2` of `2.1` |
| `Signed` / `Encrypted` | `Get-SmbConnection` | Geeft per actieve verbinding aan of het verkeer wordt ondertekend en/of versleuteld |

## Stappenplan en commando's

Lees eerst de belangrijkste beveiligings- en prestatie-instellingen van de SMB-client uit.

```powershell safe
# Belangrijkste SMB-clientinstellingen overzichtelijk tonen
Get-SmbClientConfiguration | Select-Object RequireSecuritySignature, EnableSecuritySignature,
    EnableInsecureGuestLogons, EnableMultiChannel, RequireEncryption, SessionTimeout
```

Inspecteer vervolgens alle actieve SMB-verbindingen op het werkstation om te zien welk dialect en welke beveiliging daadwerkelijk met elke server zijn onderhandeld.

```powershell safe
# Actieve SMB-verbindingen inclusief dialect, signing en encryptie bekijken
Get-SmbConnection | Format-Table ServerName, ShareName, UserName, Dialect, Signed, Encrypted -AutoSize

# Controleren of SMB Multichannel actief wordt gebruikt
Get-SmbMultichannelConnection | Format-Table ServerName, ClientIpAddress, ServerIpAddress, MaxChannels, CurrentChannels -AutoSize
```

Moet je voor een beveiligingsbeleid SMB-signing strikt afdwingen op de client, gebruik dan `Set-SmbClientConfiguration` in een verhoogde PowerShell-sessie.

```powershell change admin
# SMB-signing afdwingen op de Windows-client
Set-SmbClientConfiguration -RequireSecuritySignature $true -Confirm:$false
```

## Voorbeeld

Hieronder zie je een realistische uitvoer van `Get-SmbConnection` op een Windows 11-werkstation dat verbonden is met een moderne Windows Server-bestandsserver.

```text output
ServerName       ShareName UserName        Dialect Signed Encrypted
----------       --------- --------        ------- ------ ---------
fs01.bedrijf.nl  Projecten BEDRIJF\l.smit  3.1.1     True      True
nas01.bedrijf.nl Archief   BEDRIJF\l.smit  3.0.2     True     False
```

De verbinding met `fs01.bedrijf.nl` gebruikt het modernste dialect `3.1.1` met zowel signing als encryptie actief. De oudere NAS gebruikt dialect `3.0.2` met signing, maar zonder share-encryptie.

## Veelvoorkomende fouten

- **Toegang geweigerd na upgrade naar Windows 11 24H2**: oudere NAS-apparaten die geen SMB-signing ondersteunen of alleen gasttoegang bieden, weigeren de verbinding zodra `RequireSecuritySignature` op `True` staat en `EnableInsecureGuestLogons` op `False`. Schakel signing in op de NAS in plaats van de clientbeveiliging blijvend te verlagen.
- **SMB 1.0 nog onbedoeld aanwezig**: SMBv1 is onveilig en standaard uitgeschakeld op Windows 10 en 11. Controleer bij legacy-problemen of de server minimaal SMB 2.1 of 3.x ondersteunt.
- **Verwarring tussen signing en encryptie**: SMB-signing voorkomt manipulatie onderweg (zoals relay-aanvallen), maar versleutelt de bestandsinhoud niet. Voor vertrouwelijkheid over het netwerk is SMB-encryptie (`Encrypted = True`) nodig.
- **Geen uitvoer bij `Get-SmbConnection`**: deze cmdlet toont alleen actieve verbindingen. Open eerst een share of map een netwerkstation voordat je de onderhandelde status controleert.

## Controle achteraf

Verifieer na een wijziging of de nieuwe SMB-clientinstelling actief is en test een nieuwe verbinding naar de bestandsserver.

```powershell safe
# Clientconfiguratie en actieve verbinding opnieuw controleren
Get-SmbClientConfiguration | Select-Object RequireSecuritySignature, EnableInsecureGuestLogons, EnableMultiChannel
Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Signed, Encrypted
```

---
id: win-net-vpn-powershell-add-vpnconnection
title: IKEv2- en SSTP-VPN-profielen aanmaken en testen met Add-VpnConnection
category: windows
subcategory: Netwerk op de client
description: Maak zakelijke IKEv2- en SSTP-VPN-profielen aan op Windows 10 en 11 met PowerShell, configureer split-tunneling met specifieke routes en test de verbinding.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, VPN, Netwerk]
tags: [vpn, add-vpnconnection, ikev2, sstp, split-tunneling, add-vpnconnectionroute, rasdial, powershell, clientbeheer]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-vpn-client-problemen-diagnose, win-net-nrpt-name-resolution-policy-table, windows-powershell-test-netconnection-client-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig aanklikken van VPN-profielen via Windows Instellingen is foutgevoelig en ondersteunt niet alle zakelijke opties, zoals split-tunneling, aangepaste routes of strikte versleutelingsniveaus. Met `Add-VpnConnection` en `Add-VpnConnectionRoute` in PowerShell maak je reproduceerbare IKEv2- of SSTP-VPN-profielen aan voor één gebruiker of voor het hele apparaat, en controleer je direct of het profiel correct werkt.

## Belangrijkste onderdelen en parameters

Met onderstaande parameters van `Add-VpnConnection` bepaal je exact hoe de Windows VPN-client verbinding maakt en welk verkeer door de tunnel gaat.

| Parameter | Cmdlet | Functie |
| --- | --- | --- |
| `-Name` | `Add-VpnConnection` | Weergavenaam van het VPN-profiel in Windows |
| `-ServerAddress` | `Add-VpnConnection` | FQDN of IP-adres van de VPN-gateway (bijvoorbeeld `vpn.bedrijf.nl`) |
| `-TunnelType` | `Add-VpnConnection` | Kiest het VPN-protocol, zoals `IKEv2` of `Sstp` |
| `-EncryptionLevel` | `Add-VpnConnection` | Bepaalt het versleutelingsniveau (`Required` of `Maximum` aanbevolen) |
| `-AuthenticationMethod` | `Add-VpnConnection` | Authenticatiemethode, zoals `Eap` of `MachineCertificate` |
| `-SplitTunneling` | `Add-VpnConnection` | Stuurt alleen specifieke interne subnetten door de VPN en overig verkeer direct naar internet |
| `-AllUserConnection` | `Add-VpnConnection` | Maakt het profiel beschikbaar voor alle gebruikers op het apparaat (vereist admin) |
| `-DestinationPrefix` | `Add-VpnConnectionRoute` | Voegt een intern IP-subnet (CIDR) toe dat via de split-tunnel VPN wordt gerouteerd |

## Stappenplan en commando's

Maak een IKEv2-VPN-profiel aan met split-tunneling, een interne DNS-suffix en een expliciete route naar het bedrijfsnetwerk `10.20.0.0/16`.

```powershell change admin
# IKEv2-VPN-profiel aanmaken met split-tunneling
Add-VpnConnection -Name "Bedrijf-VPN-IKEv2" `
    -ServerAddress "vpn.bedrijf.nl" `
    -TunnelType IKEv2 `
    -EncryptionLevel Required `
    -AuthenticationMethod Eap `
    -SplitTunneling `
    -DnsSuffix "bedrijf.local" `
    -RememberCredential

# Intern subnet toevoegen dat via de split-tunnel VPN moet lopen
Add-VpnConnectionRoute -ConnectionName "Bedrijf-VPN-IKEv2" -DestinationPrefix "10.20.0.0/16"
```

Wanneer een firewall op gastnetwerken UDP-poorten 500 en 4500 voor IKEv2 blokkeert, is een SSTP-profiel over TCP-poort 443 een praktisch alternatief.

```powershell change admin
# SSTP-fallback VPN-profiel aanmaken over HTTPS (TCP 443)
Add-VpnConnection -Name "Bedrijf-VPN-SSTP" `
    -ServerAddress "vpn.bedrijf.nl" `
    -TunnelType Sstp `
    -EncryptionLevel Required `
    -AuthenticationMethod Eap `
    -SplitTunneling `
    -DnsSuffix "bedrijf.local"
```

Controleer de aangemaakte profielen en test de verbinding eventueel via `rasdial` (bij gebruikersnaam/wachtwoord of geconfigureerde referenties).

```powershell safe
# Alle VPN-profielen en hun instellingen inspecteren
Get-VpnConnection | Format-Table Name, ServerAddress, TunnelType, SplitTunneling, ConnectionStatus -AutoSize
```

## Voorbeeld

Hieronder zie je het overzicht van de aangemaakte VPN-profielen na configuratie op een Windows 11-laptop.

```text output
Name              ServerAddress  TunnelType SplitTunneling ConnectionStatus
----              -------------  ---------- -------------- ----------------
Bedrijf-VPN-IKEv2 vpn.bedrijf.nl Ikev2                True Connected
Bedrijf-VPN-SSTP  vpn.bedrijf.nl Sstp                 True Disconnected
```

De kolom `SplitTunneling` staat op `True` en `Bedrijf-VPN-IKEv2` geeft `Connected` terug zodra de tunnel succesvol is opgebouwd.

## Veelvoorkomende fouten

- **Split-tunneling inschakelen zonder routes toe te voegen**: zonder `Add-VpnConnectionRoute` voegt Windows alleen een route toe voor het subnet van het ontvangen VPN-IP-adres. Andere interne VLAN's blijven dan onbereikbaar.
- **Certificaatnaam komt niet overeen met `ServerAddress`**: bij zowel IKEv2 als SSTP moet het SSL/TLS-certificaat op de VPN-server exact overeenkomen met de opgegeven FQDN. Een los IP-adres gebruiken veroorzaakt vrijwel altijd een certificaatfout.
- **Vergeten `-AllUserConnection` bij systeem- of Intune-uitrol**: een profiel dat zonder `-AllUserConnection` onder het `SYSTEM`-account wordt aangemaakt, is niet zichtbaar voor de aangemelde gebruiker.
- **Poorten geblokkeerd door lokale router of gastnetwerk**: IKEv2 vereist uitgaand UDP 500 en UDP 4500. Test bij verbindingsproblemen eerst de bereikbaarheid of schakel over naar SSTP (TCP 443).

## Controle achteraf

Controleer na het opzetten van de VPN-verbinding of de toegevoegde route aanwezig is in de routeringstabel en of een interne server bereikbaar is.

```powershell safe
# Controleren of de VPN-route actief is en interne server testen
Get-NetRoute -DestinationPrefix "10.20.0.0/16" | Format-Table DestinationPrefix, NextHop, InterfaceAlias, RouteMetric -AutoSize
Test-NetConnection -ComputerName "10.20.0.10" -Port 443
```

---
id: win-net-winhttp-vs-wininet-proxy-client
title: Verschil tussen WinINET- en WinHTTP-proxy-instellingen op Windows
category: windows
subcategory: Netwerk op de client
description: Begrijp het verschil tussen WinINET-proxy-instellingen voor gebruikersapplicaties en WinHTTP-proxy-instellingen voor Windows-services en los proxyconflicten gericht op.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Netwerk, Proxy, PowerShell]
tags: [proxy, winhttp, wininet, netsh-winhttp, internet-settings, pac, windows-update, systeemservices, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-proxy-instellingen-diagnose, windows-powershell-test-netconnection-client-diagnose, win-net-nrpt-name-resolution-policy-table]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klassieke storing op zakelijke werkstations is dat websites in Edge of Chrome prima werken, terwijl Windows Update, Microsoft Defender, BITS of de Intune Management Extension geen verbinding met internet krijgen. De oorzaak ligt bijna altijd in het feit dat Windows twee gescheiden proxy-stacks gebruikt: **WinINET** (gebruikerscontext) en **WinHTTP** (systeemcontext). Door het verschil te begrijpen en beide lagen gericht te controleren, los je proxyproblemen snel en structureel op.

## Belangrijkste onderdelen en verschillen

WinINET en WinHTTP worden op verschillende plekken opgeslagen en door verschillende soorten processen uitgelezen.

| Kenmerk | WinINET | WinHTTP |
| --- | --- | --- |
| Doelgroep | Interactieve gebruikersapplicaties | Achtergrondservices en systeemprocessen |
| Voorbeelden | Microsoft Edge, Chrome, Office, PowerShell (gebruikerssessie) | Windows Update, Defender, BITS, Intune, Windows Activation |
| Scope | Per gebruiker (`HKCU`) of via GPO per machine | Systeembreed (`HKLM`) |
| Configuratie | Windows Instellingen > Netwerk en internet > Proxy | `netsh winhttp` of Groepsbeleid / MDM |
| Registerlocatie | `HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings` | `HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Internet Settings\Connections` (`WinHttpSettings`) |
| PAC-script / WPAD | Volledig ondersteund via `AutoConfigURL` | Beperkt; statische proxy via `netsh winhttp` of WPAD via WinHTTP AutoProxy-service |

## Stappenplan en commando's

Controleer eerst beide proxy-lagen naast elkaar om direct te zien waar het verschil zit.

```powershell safe
# 1. WinINET-proxy van de huidige gebruiker uitlezen
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" |
    Select-Object ProxyEnable, ProxyServer, ProxyOverride, AutoConfigURL

# 2. WinHTTP-proxy op systeemniveau uitlezen
netsh winhttp show proxy
```

Wanneer systeemservices via dezelfde statische proxy naar buiten moeten als de gebruiker, stel je de WinHTTP-proxy in of importeer je deze vanuit WinINET. Gebruik hiervoor een verhoogde opdrachtprompt of PowerShell-sessie.

```cmd admin
netsh winhttp set proxy proxy-server="http=proxy.bedrijf.local:8080;https=proxy.bedrijf.local:8080" bypass-list="*.bedrijf.local;10.*;<local>"
```

Wil je de statische WinINET-instelling van het huidige gebruikersprofiel overnemen naar WinHTTP, of juist terugzetten naar directe verbinding zonder proxy, gebruik dan deze commando's:

```cmd admin
netsh winhttp import proxy source=ie
netsh winhttp reset proxy
```

## Voorbeeld

Onderstaande uitvoer laat een veelvoorkomende situatie zien waarin een gebruiker wél een proxy heeft ingesteld, maar WinHTTP nog op directe toegang staat.

```text output
Current WinHTTP proxy settings:

    Direct access (no proxy server).
```

Na het instellen met `netsh winhttp set proxy` verandert de uitvoer naar:

```text output
Current WinHTTP proxy settings:

    Proxy Server(s) :  http=proxy.bedrijf.local:8080;https=proxy.bedrijf.local:8080
    Bypass List     :  *.bedrijf.local;10.*;<local>
```

Vanaf dit moment kunnen ook achtergrondservices zoals Windows Update en Defender via de bedrijfsproxy communiceren.

## Veelvoorkomende fouten

- **`import proxy source=ie` gebruiken bij een PAC-bestand**: `netsh winhttp import proxy source=ie` importeert alleen een handmatig ingestelde statische proxy (`ProxyServer`), géén `AutoConfigURL` (PAC-script). Bij gebruik van een PAC-bestand blijft WinHTTP op `Direct access` staan.
- **Vergeten `<local>` en interne domeinen in de bypass-list**: zonder bypass voor interne domeinen en `<local>` sturen systeemservices ook intern verkeer (zoals WSUS of lokale servers) naar de proxy, wat authenticatiefouten of vertraging geeft.
- **Alleen in de eigen gebruikerssessie testen**: een `Invoke-WebRequest` in jouw gebruikerssessie gebruikt WinINET, niet WinHTTP. Daarmee bewijs je nog niet dat het `SYSTEM`-account internettoegang heeft.
- **Oude proxy laten staan bij thuiswerken**: een hard ingestelde WinHTTP-proxy met een onbereikbare interne proxyserver blokkeert Windows Update zodra een laptop buiten het bedrijfsnetwerk werkt.

## Controle achteraf

Controleer de actieve WinHTTP-instellingen opnieuw en verifieer of de `WinHttpAutoProxySvc`-service draait wanneer automatische proxydetectie wordt gebruikt.

```powershell safe
# WinHTTP-configuratie en AutoProxy-service controleren
netsh winhttp show proxy
Get-Service -Name WinHttpAutoProxySvc | Select-Object Name, Status, StartType
```

---
id: win-net-hosts-lmhosts-dns-suffix-searchlist
title: DNS Suffix Search List en naamresolutievolgorde configureren
category: windows
subcategory: Netwerk op de client
description: Configureer de DNS Suffix Search List op Windows-clients met Set-DnsClientGlobalSetting en begrijp de exacte volgorde waarin Windows korte hostnamen oplost.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, DNS, Netwerk]
tags: [dns-suffix, search-list, set-dnsclientglobalsetting, hosts, lmhosts, naamresolutie, fqdn, powershell, dns]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-hosts-bestand-aanpassen-testen, dns-cache-legen-windows, ipconfig-ip-configuratie, win-net-nrpt-name-resolution-policy-table]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker of applicatie een korte naam gebruikt zonder domeinnaam (een single-label naam zoals `fileserver` in plaats van `fileserver.intern.bedrijf.local`), plakt Windows automatisch domeinsuffixen achter die naam om een geldige FQDN op te bouwen. In omgevingen met meerdere interne domeinen of VPN-verbindingen mislukt dit vaak als de DNS Suffix Search List niet juist is ingesteld. Met `Set-DnsClientGlobalSetting` beheer je deze zoeklijst centraal via PowerShell en voorkom je onnodige terugval naar verouderde protocollen zoals NetBIOS of `lmhosts`.

## Belangrijkste onderdelen en parameters

Windows lost een korte hostnaam standaard in een vaste volgorde op. Pas wanneer een stap geen resultaat geeft, gaat het systeem door naar de volgende stap.

| Stap | Mechanisme | Uitleg |
| --- | --- | --- |
| 1 | Eigen hostnaam | Windows controleert of de naam overeenkomt met de lokale computernaam |
| 2 | DNS-clientcache en `hosts` | De DNS-client leest de lokale cache waarin regels uit `C:\Windows\System32\drivers\etc\hosts` vooraf zijn geladen |
| 3 | DNS-server met Suffix Search List | Windows probeert de korte naam met elk suffix uit de zoeklijst (in volgorde) bij de DNS-server |
| 4 | Link-local / NetBIOS / `lmhosts` | Als DNS faalt, kan Windows terugvallen op mDNS, LLMNR, NetBIOS-broadcast of `lmhosts` (indien ingeschakeld) |

| Cmdlet | Functie |
| --- | --- |
| `Get-DnsClientGlobalSetting` | Toont de huidige globale `SuffixSearchList` en `UseDevolution` |
| `Set-DnsClientGlobalSetting` | Stelt de geordende `SuffixSearchList` in voor het hele systeem |
| `Get-DnsClient` | Toont per netwerkadapter het verbindingsspecifieke DNS-suffix |
| `Set-DnsClient` | Wijzigt het verbindingsspecifieke suffix en dynamische DNS-registratie op één adapter |

## Stappenplan en commando's

Inspecteer eerst de huidige globale DNS-suffixlijst en de verbindingsspecifieke suffixen per adapter.

```powershell safe
# Huidige globale DNS Suffix Search List bekijken
Get-DnsClientGlobalSetting | Select-Object SuffixSearchList, UseDevolution, DevolutionLevel

# Verbindingsspecifieke DNS-suffixen per adapter tonen
Get-DnsClient | Format-Table InterfaceAlias, ConnectionSpecificSuffix, RegisterThisConnectionsAddress -AutoSize
```

Stel vervolgens een vaste, geordende `SuffixSearchList` in via PowerShell. Zet het meest gebruikte interne domein altijd bovenaan om onnodige DNS-queries te voorkomen.

```powershell change admin
# Globale DNS Suffix Search List instellen in gewenste zoekvolgorde
Set-DnsClientGlobalSetting -SuffixSearchList @("intern.bedrijf.local", "bedrijf.local", "dmz.bedrijf.local")
```

Wil je op een specifieke adapter ook het verbindingsspecifieke suffix instellen (bijvoorbeeld wanneer DHCP optie 15 niet wordt meegegeven), gebruik dan `Set-DnsClient`.

```powershell change admin
# Verbindingsspecifiek DNS-suffix instellen op de Ethernet-adapter
Set-DnsClient -InterfaceAlias "Ethernet" -ConnectionSpecificSuffix "intern.bedrijf.local"
```

## Voorbeeld

Hieronder zie je de uitvoer van `Get-DnsClientGlobalSetting` na het instellen van de zoeklijst op een Windows 11-werkstation.

```text output
UseSuffixSearchList : True
SuffixSearchList    : {intern.bedrijf.local, bedrijf.local, dmz.bedrijf.local}
UseDevolution       : True
DevolutionLevel     : 0
```

Wanneer een gebruiker nu verbinding maakt met `fileserver`, vraagt Windows eerst `fileserver.intern.bedrijf.local` op bij de DNS-server en pas bij `NXDOMAIN` het volgende domein uit de lijst.

## Veelvoorkomende fouten

- **Verbindingsspecifieke DHCP-suffixen worden genegeerd**: zodra je een niet-lege globale `SuffixSearchList` instelt, gebruikt Windows uitsluitend die lijst en worden verbindingsspecifieke suffixen van DHCP of VPN niet meer automatisch meegenomen. Neem daarom alle benodigde domeinen op in de lijst.
- **GPO overschrijft lokale instellingen**: als het Groepsbeleid *DNS Suffix Search List* actief is, worden handmatige wijzigingen met `Set-DnsClientGlobalSetting` bij de volgende beleidsverversing overschreven.
- **Verouderde regels in `hosts` of `lmhosts`**: een vergeten invoer in het `hosts`-bestand heeft altijd voorrang op de DNS-server en de suffix-zoeklijst, waardoor een korte naam onverwacht naar een oud IP-adres blijft wijzen.
- **Te lange zoeklijst veroorzaakt trage time-outs**: een lijst met zes of meer domeinen leidt bij typefouten in korte namen tot veel mislukte DNS-aanvragen achter elkaar. Houd de lijst compact.

## Controle achteraf

Leeg de DNS-cache, controleer de actieve zoeklijst met `ipconfig /all` en test het oplossen van een korte hostnaam met `Resolve-DnsName`.

```powershell safe
# DNS-cache legen en korte naamresolutie met suffix-zoeklijst testen
Clear-DnsClientCache
Get-DnsClientGlobalSetting | Select-Object SuffixSearchList
Resolve-DnsName -Name "fileserver" -Type A
```
