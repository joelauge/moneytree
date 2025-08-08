import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const PORTS = {
  REACT_APP: 3000,
  BOT_SERVER: 3002
};

async function findProcessesOnPort(port: number): Promise<string[]> {
  try {
    const { stdout } = await execAsync(`lsof -i :${port} -t`);
    return stdout.trim().split('\n').filter(Boolean);
  } catch (error) {
    return [];
  }
}

async function killProcess(pid: string): Promise<void> {
  try {
    await execAsync(`kill -9 ${pid}`);
    console.log(`Successfully killed process ${pid}`);
  } catch (error) {
    console.error(`Failed to kill process ${pid}:`, error);
  }
}

export async function clearPorts(): Promise<void> {
  console.log('Checking for processes on required ports...');
  
  for (const [service, port] of Object.entries(PORTS)) {
    const pids = await findProcessesOnPort(port);
    if (pids.length > 0) {
      console.log(`Found ${pids.length} process(es) using ${service} port ${port}`);
      for (const pid of pids) {
        await killProcess(pid);
      }
    } else {
      console.log(`No process found on ${service} port ${port}`);
    }
  }

  // Add a small delay to ensure processes are fully terminated
  await new Promise(resolve => setTimeout(resolve, 1000));
}

// If running directly
if (process.argv[1] === import.meta.url) {
  clearPorts().catch(console.error);
}

export { PORTS }; 