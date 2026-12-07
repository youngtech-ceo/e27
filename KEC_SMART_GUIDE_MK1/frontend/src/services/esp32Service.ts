import { MovementCommand, RobotTelemetry } from '../utils/types';

export interface Esp32CommandResult {
  ok: boolean;
  command: MovementCommand;
  blockedByObstacle: boolean;
  message: string;
  telemetry: RobotTelemetry;
}

/**
 * ESP32 HTTP Communication Adapter.
 * Phase 1 runs in SIMULATED_DEV mode cleanly in the browser while exposing
 * the exact HTTP contract (`GET /status`, `GET /distance`, `GET /cmd?cmd=F|B|L|R|S`)
 * that Phase 8 wires directly to the ESP32 DevKit V1.
 */
export class Esp32Service {
  private baseUrl: string;
  private mode: 'SIMULATED_DEV' | 'HTTP_LIVE';
  private obstacleStopCm: number;
  private leaseMs: number;
  private simulatedState: RobotTelemetry;

  constructor(
    baseUrl: string,
    mode: 'SIMULATED_DEV' | 'HTTP_LIVE' = 'SIMULATED_DEV',
    obstacleStopCm = 30,
    leaseMs = 800
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.mode = mode;
    this.obstacleStopCm = obstacleStopCm;
    this.leaseMs = leaseMs;
    this.simulatedState = {
      connected: true,
      mode: 'SIMULATED_DEV',
      esp32Ip: this.baseUrl,
      wifiSsid: 'KEC-ROBOT-LAB (DEV SIM)',
      rssiDbm: -52,
      distanceCm: 145,
      obstacleFrontBlocked: false,
      approachTriggered: false,
      currentCommand: 'S',
      emergencyStopped: false,
      leaseRemainingMs: 0,
      uptimeSec: 124,
      motorDriverStatus: 'PROVISIONAL_BENCH_SIM',
      lastUpdatedAt: new Date().toISOString(),
    };
  }

  configure(options: {
    baseUrl?: string;
    mode?: 'SIMULATED_DEV' | 'HTTP_LIVE';
    obstacleStopCm?: number;
    leaseMs?: number;
  }): void {
    if (options.baseUrl) this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    if (options.mode) this.mode = options.mode;
    if (typeof options.obstacleStopCm === 'number') this.obstacleStopCm = options.obstacleStopCm;
    if (typeof options.leaseMs === 'number') this.leaseMs = options.leaseMs;
    this.simulatedState.mode = this.mode;
    this.simulatedState.esp32Ip = this.baseUrl;
  }

  setSimulatedDistance(distanceCm: number, approachThresholdCm = 100): RobotTelemetry {
    const clamped = Math.max(2, Math.min(400, Math.round(distanceCm)));
    const blocked = clamped <= this.obstacleStopCm;
    this.simulatedState = {
      ...this.simulatedState,
      distanceCm: clamped,
      obstacleFrontBlocked: blocked,
      approachTriggered: clamped <= approachThresholdCm,
      currentCommand:
        blocked && this.simulatedState.currentCommand === 'F'
          ? 'S'
          : this.simulatedState.currentCommand,
      lastUpdatedAt: new Date().toISOString(),
    };
    return { ...this.simulatedState };
  }

  async getStatus(): Promise<RobotTelemetry> {
    if (this.mode === 'SIMULATED_DEV') {
      this.simulatedState = {
        ...this.simulatedState,
        uptimeSec: this.simulatedState.uptimeSec + 1,
        leaseRemainingMs: Math.max(0, this.simulatedState.leaseRemainingMs - 250),
        currentCommand:
          this.simulatedState.leaseRemainingMs <= 250 &&
          this.simulatedState.currentCommand !== 'S'
            ? 'S'
            : this.simulatedState.currentCommand,
        lastUpdatedAt: new Date().toISOString(),
      };
      return { ...this.simulatedState };
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1800);
    try {
      const response = await fetch(`${this.baseUrl}/status`, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`ESP32 /status returned HTTP ${response.status}`);
      }
      const data = await response.json();
      return {
        connected: true,
        mode: 'HTTP_LIVE',
        esp32Ip: this.baseUrl,
        wifiSsid: data.wifiSsid ?? 'Connected',
        rssiDbm: Number(data.rssi ?? -60),
        distanceCm: Number(data.distanceCm ?? 400),
        obstacleFrontBlocked: Boolean(data.obstacleBlocked),
        approachTriggered: Boolean(data.approachDetected),
        currentCommand: (data.command as MovementCommand) ?? 'S',
        emergencyStopped: Boolean(data.emergencyStop),
        leaseRemainingMs: Number(data.leaseRemainingMs ?? 0),
        uptimeSec: Number(data.uptimeSec ?? 0),
        motorDriverStatus: data.emergencyStop ? 'STANDBY' : 'ACTIVE',
        lastUpdatedAt: new Date().toISOString(),
      };
    } catch {
      return {
        ...this.simulatedState,
        connected: false,
        mode: 'OFFLINE',
        currentCommand: 'S',
        lastUpdatedAt: new Date().toISOString(),
      };
    } finally {
      window.clearTimeout(timer);
    }
  }

  async sendCommand(cmd: MovementCommand, isEmergency = false): Promise<Esp32CommandResult> {
    if (this.mode === 'SIMULATED_DEV') {
      if (isEmergency) {
        this.simulatedState = {
          ...this.simulatedState,
          currentCommand: 'S',
          emergencyStopped: true,
          leaseRemainingMs: 0,
          motorDriverStatus: 'STANDBY',
          lastUpdatedAt: new Date().toISOString(),
        };
        return {
          ok: true,
          command: 'S',
          blockedByObstacle: false,
          message: 'EMERGENCY STOP latched (simulated hardware safety).',
          telemetry: { ...this.simulatedState },
        };
      }

      if (cmd === 'F' && this.simulatedState.obstacleFrontBlocked) {
        this.simulatedState = {
          ...this.simulatedState,
          currentCommand: 'S',
          leaseRemainingMs: 0,
          lastUpdatedAt: new Date().toISOString(),
        };
        return {
          ok: false,
          command: 'S',
          blockedByObstacle: true,
          message: `Forward blocked: front obstacle at ${this.simulatedState.distanceCm} cm (<= ${this.obstacleStopCm} cm).`,
          telemetry: { ...this.simulatedState },
        };
      }

      this.simulatedState = {
        ...this.simulatedState,
        currentCommand: cmd,
        emergencyStopped: false,
        leaseRemainingMs: cmd === 'S' ? 0 : this.leaseMs,
        motorDriverStatus: cmd === 'S' ? 'STANDBY' : 'PROVISIONAL_BENCH_SIM',
        lastUpdatedAt: new Date().toISOString(),
      };
      return {
        ok: true,
        command: cmd,
        blockedByObstacle: false,
        message: cmd === 'S' ? 'Motors stopped.' : `Simulated command ${cmd} accepted (${this.leaseMs}ms lease).`,
        telemetry: { ...this.simulatedState },
      };
    }

    const endpoint = `${this.baseUrl}/cmd?cmd=${encodeURIComponent(cmd)}${isEmergency ? '&estop=1' : ''}`;
    const response = await fetch(endpoint);
    const data = await response.json();
    const telemetry = await this.getStatus();
    return {
      ok: Boolean(data.accepted ?? response.ok),
      command: (data.command as MovementCommand) ?? cmd,
      blockedByObstacle: Boolean(data.blockedByObstacle),
      message: data.message ?? 'Command processed by ESP32',
      telemetry,
    };
  }
}

export const esp32Service = new Esp32Service(
  import.meta.env.VITE_ESP32_BASE_URL || 'http://192.168.4.1',
  'SIMULATED_DEV'
);
