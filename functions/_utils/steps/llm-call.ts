const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || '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';

export async function executeLlmCall(stepConfig: any, input: any): Promise<{ output: any, error?: string }> {
  try {
    const inputString = typeof input === 'object' ? JSON.stringify(input) : String(input);
    const userPrompt = stepConfig.user_prompt_template 
      ? stepConfig.user_prompt_template.replace('{{input}}', inputString)
      : inputString;

    const executeRequest = async () => {
      const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        },
        body: JSON.stringify({
          model: stepConfig.model || 'meta/llama-3.1-8b-instruct',
          messages: [
            { role: 'system', content: stepConfig.system_prompt || 'You are a helpful assistant.' },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 1024,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`NVIDIA API Error: ${response.statusText}`);
      }

      const data = await response.json();
      return { output: data.choices[0].message.content };
    };

    try {
      return await executeRequest();
    } catch (err) {
      console.log('LLM Call failed, retrying in 2 seconds...', err);
      await new Promise(resolve => setTimeout(resolve, 2000));
      return await executeRequest();
    }
  } catch (error: any) {
    return { output: null, error: error.message || 'Unknown error during LLM call' };
  }
}
