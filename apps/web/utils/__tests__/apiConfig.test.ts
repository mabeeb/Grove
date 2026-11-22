import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const mockStorage = new Map<string, string>();

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, val: string) => {
      mockStorage.set(key, val);
    }),
    removeItem: vi.fn(async (key: string) => {
      mockStorage.delete(key);
    }),
  },
}));

describe('API base URL & LAN configuration', () => {
  const originalEnv = process.env.EXPO_PUBLIC_API_URL;

  beforeEach(() => {
    mockStorage.clear();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL;
    } else {
      process.env.EXPO_PUBLIC_API_URL = originalEnv;
    }
  });

  it('defaults API_BASE_URL to http://127.0.0.1:8000 when EXPO_PUBLIC_API_URL is unset', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    const { API_BASE_URL } = await import('../planEngine');
    expect(API_BASE_URL).toBe('http://127.0.0.1:8000');
  });

  it('uses EXPO_PUBLIC_API_URL when set (including stripping trailing slashes)', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.42:8000/';
    const { API_BASE_URL } = await import('../planEngine');
    expect(API_BASE_URL).toBe('http://192.168.1.42:8000');
  });

  it('loads the exercise library from API_BASE_URL and caches approved exercises', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.42:8000';
    const sampleBundle = {
      version: '1.0',
      exercises: [
        {
          id: 'march-in-place',
          name: 'March in place',
          category: 'cardio',
          group: 'cardio',
          difficulty: 'beginner',
          primary: ['hips'],
          secondary: {},
          position: 'standing',
          floor_work: false,
          equipment: [],
          format: 'timed',
          seated_ok: false,
          seated_version: 'seated-march',
          cautions: ['Land softly'],
          review: 'approved',
        },
      ],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleBundle,
    });
    global.fetch = fetchMock as any;

    const { loadExerciseLibrary } = await import('../../data/exercisesData');
    const result = await loadExerciseLibrary();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://192.168.1.42:8000/v1/content/bundle');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('march-in-place');
  });

  it('falls back to cached exercise bundle when offline even when LAN API_BASE_URL is configured', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.42:8000';
    const cachedBundle = {
      version: '1.0',
      exercises: [
        {
          id: 'wall-push-up',
          name: 'Wall push-up',
          category: 'strength',
          group: 'push',
          difficulty: 'beginner',
          primary: ['chest'],
          secondary: {},
          position: 'standing',
          floor_work: false,
          equipment: ['wall'],
          format: 'reps',
          seated_ok: false,
          seated_version: null,
          cautions: ['Hands at chest height'],
          review: 'approved',
        },
      ],
    };
    mockStorage.set('@workout_app_content_bundle', JSON.stringify(cachedBundle));
    global.fetch = vi.fn().mockRejectedValue(new Error('Network unreachable')) as any;

    const { loadExerciseLibrary } = await import('../../data/exercisesData');
    const result = await loadExerciseLibrary();

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('wall-push-up');
  });

  it('has no hardcoded 127.0.0.1:8000 in API client modules outside planEngine default', () => {
    const webRoot = path.resolve(__dirname, '../..');
    const apiClientFiles = [
      'data/exercisesData.ts',
      'utils/offlineQueue.ts',
      'utils/focusWorkouts.ts',
      'utils/UserContext.tsx',
      'screens/YourGoalScreen.tsx',
      'screens/CheckinScreen.tsx',
      'screens/WorkoutScreen.tsx',
      'screens/HomeScreen.tsx',
    ];

    for (const rel of apiClientFiles) {
      const full = path.join(webRoot, rel);
      if (!fs.existsSync(full)) continue;
      const content = fs.readFileSync(full, 'utf-8');
      expect(content, `${rel} must not hardcode 127.0.0.1:8000`).not.toContain('127.0.0.1:8000');
      expect(content, `${rel} must not hardcode localhost:8000`).not.toContain('localhost:8000');
    }
  });

  it('verifies Start-WorkoutApp.ps1 LAN IP detection helpers with mocked adapters', () => {
    if (process.platform !== 'win32') return;
    const launcherPath = path.resolve(__dirname, '../../../../Start-WorkoutApp.ps1');
    const psScript = `
      . "${launcherPath.split('\\').join('\\\\')}" -DotSourceHelpers

      if (-not (Test-PrivateLanIPv4 "192.168.1.25")) { throw "Expected 192.168.1.25 valid" }
      if (-not (Test-PrivateLanIPv4 "10.0.0.14")) { throw "Expected 10.0.0.14 valid" }
      if (-not (Test-PrivateLanIPv4 "172.16.5.9")) { throw "Expected 172.16.5.9 valid" }
      if (-not (Test-PrivateLanIPv4 "172.31.255.1")) { throw "Expected 172.31.255.1 valid" }
      if (Test-PrivateLanIPv4 "172.15.0.1") { throw "172.15.0.1 is public" }
      if (Test-PrivateLanIPv4 "172.32.0.1") { throw "172.32.0.1 is public" }
      if (Test-PrivateLanIPv4 "127.0.0.1") { throw "Loopback must fail" }
      if (Test-PrivateLanIPv4 "169.254.10.2") { throw "APIPA must fail" }
      if (Test-PrivateLanIPv4 "8.8.8.8") { throw "Public IP must fail" }

      if (-not (Test-VirtualAdapter "vEthernet (WSL)" "Hyper-V Virtual Ethernet Adapter")) { throw "WSL must be virtual" }
      if (-not (Test-VirtualAdapter "VMware Network Adapter VMnet8" "VMware Virtual Ethernet")) { throw "VMware must be virtual" }
      if (Test-VirtualAdapter "Wi-Fi" "Intel(R) Wi-Fi 6 AX201") { throw "Physical Wi-Fi must not be virtual" }

      $singleWifi = Resolve-LanIPv4Address -Candidates @(
        [pscustomobject]@{ IPAddress = "127.0.0.1"; InterfaceAlias = "Loopback Pseudo-Interface 1"; InterfaceDescription = "Loopback"; Status = "Up"; HasGateway = $false; IsWireless = $false },
        [pscustomobject]@{ IPAddress = "172.24.112.1"; InterfaceAlias = "vEthernet (WSL)"; InterfaceDescription = "Hyper-V Virtual Ethernet Adapter"; Status = "Up"; HasGateway = $false; IsWireless = $false },
        [pscustomobject]@{ IPAddress = "192.168.1.88"; InterfaceAlias = "Wi-Fi"; InterfaceDescription = "Intel(R) Wi-Fi 6 AX201"; Status = "Up"; HasGateway = $true; IsWireless = $true },
        [pscustomobject]@{ IPAddress = "192.168.1.99"; InterfaceAlias = "Ethernet"; InterfaceDescription = "Realtek PCIe GbE"; Status = "Disconnected"; HasGateway = $false; IsWireless = $false }
      )
      if (-not $singleWifi.Ok -or $singleWifi.IPAddress -ne "192.168.1.88") {
        throw "Expected 192.168.1.88, got $($singleWifi | ConvertTo-Json -Compress)"
      }

      $noneAvailable = Resolve-LanIPv4Address -Candidates @(
        [pscustomobject]@{ IPAddress = "127.0.0.1"; InterfaceAlias = "Loopback"; InterfaceDescription = "Loopback"; Status = "Up"; HasGateway = $false; IsWireless = $false },
        [pscustomobject]@{ IPAddress = "192.168.1.88"; InterfaceAlias = "Wi-Fi"; InterfaceDescription = "Intel Wi-Fi"; Status = "Disconnected"; HasGateway = $false; IsWireless = $true }
      )
      if ($noneAvailable.Ok) { throw "Expected failure when no connected private IP exists" }

      $ambiguous = Resolve-LanIPv4Address -Candidates @(
        [pscustomobject]@{ IPAddress = "192.168.1.88"; InterfaceAlias = "Wi-Fi"; InterfaceDescription = "Intel Wi-Fi"; Status = "Up"; HasGateway = $true; IsWireless = $true },
        [pscustomobject]@{ IPAddress = "10.0.0.45"; InterfaceAlias = "Ethernet"; InterfaceDescription = "Realtek PCIe GbE"; Status = "Up"; HasGateway = $true; IsWireless = $false }
      )
      if ($ambiguous.Ok) { throw "Expected ambiguity failure when two active gateways exist" }

      Write-Output "PS_HELPERS_OK"
    `;

    const out = execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psScript], {
      encoding: 'utf-8',
    });
    expect(out).toContain('PS_HELPERS_OK');
  });
});
