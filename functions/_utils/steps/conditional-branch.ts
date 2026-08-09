export async function executeConditionalBranch(stepConfig: any, input: any): Promise<{ output: any, skip_count?: number, error?: string }> {
  try {
    const { condition, if_true_skip = 0, if_false_skip = 0 } = stepConfig;
    if (!condition) {
       return { output: null, error: 'Condition missing' };
    }

    const { field, operator, value } = condition;
    const actualValue = input ? input[field] : undefined;

    let conditionMet = false;

    switch (operator) {
      case 'equals':
        conditionMet = actualValue === value;
        break;
      case 'contains':
        if (typeof actualValue === 'string' || Array.isArray(actualValue)) {
          conditionMet = actualValue.includes(value);
        }
        break;
      case 'gt':
        conditionMet = actualValue > value;
        break;
      case 'lt':
        conditionMet = actualValue < value;
        break;
      case 'exists':
        conditionMet = actualValue !== undefined && actualValue !== null;
        break;
      default:
        return { output: null, error: `Unknown operator ${operator}` };
    }

    const skip_count = conditionMet ? if_true_skip : if_false_skip;

    return { 
      output: { condition_met: conditionMet, evaluated_value: actualValue },
      skip_count
    };
  } catch (error: any) {
    return { output: null, error: error.message || 'Unknown error during conditional branch' };
  }
}
