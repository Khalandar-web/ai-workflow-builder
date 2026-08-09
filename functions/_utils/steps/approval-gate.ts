export async function executeApprovalGate(stepConfig: any, input: any): Promise<{ pause?: boolean, message?: string, output?: any, error?: string }> {
  try {
    return {
      pause: true,
      message: stepConfig.message || 'Awaiting approval',
      output: input // passthrough
    };
  } catch (error: any) {
    return { output: null, error: error.message || 'Unknown error during approval gate' };
  }
}
