export async function executeHttpRequest(stepConfig: any, input: any): Promise<{ output: any, error?: string }> {
  try {
    const executeRequest = async () => {
      const response = await fetch(stepConfig.url, {
        method: stepConfig.method || 'GET',
        headers: stepConfig.headers || {},
        body: stepConfig.body ? JSON.stringify(stepConfig.body) : undefined,
      });

      if (!response.ok) {
        throw new Error(`HTTP Request Error: ${response.statusText}`);
      }
      
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        return { output: data };
      }
      const data = await response.text();
      return { output: data };
    };

    try {
      return await executeRequest();
    } catch (err) {
      console.log('HTTP Request failed, retrying in 2 seconds...', err);
      await new Promise(resolve => setTimeout(resolve, 2000));
      return await executeRequest();
    }
  } catch (error: any) {
    return { output: null, error: error.message || 'Unknown error during HTTP request' };
  }
}
