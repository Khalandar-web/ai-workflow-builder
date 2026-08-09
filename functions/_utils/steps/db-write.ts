import { adminQuery } from '../graphql';

function replaceTemplateVars(template: any, input: any): any {
  if (typeof template === 'string') {
    return template.replace(/\{\{input\.([a-zA-Z0-9_]+)\}\}/g, (match, p1) => {
      return input && input[p1] !== undefined ? input[p1] : match;
    });
  } else if (Array.isArray(template)) {
    return template.map(item => replaceTemplateVars(item, input));
  } else if (typeof template === 'object' && template !== null) {
    const result: any = {};
    for (const key in template) {
      result[key] = replaceTemplateVars(template[key], input);
    }
    return result;
  }
  return template;
}

export async function executeDbWrite(stepConfig: any, input: any): Promise<{ output: any, error?: string }> {
  try {
    const { table, data_template } = stepConfig;
    if (!table || !data_template) {
      return { output: null, error: 'Missing table or data_template in step config' };
    }

    const data = replaceTemplateVars(data_template, input);

    // Simplistic arbitrary insert mutation generation
    const fields = Object.keys(data).join(', ');
    const query = `
      mutation InsertData($data: [${table}_insert_input!]!) {
        insert_${table}(objects: $data) {
          returning {
            id
          }
        }
      }
    `;

    const result = await adminQuery(query, { data: [data] });
    return { output: result[`insert_${table}`].returning[0] };
  } catch (error: any) {
    return { output: null, error: error.message || 'Unknown error during DB write' };
  }
}
