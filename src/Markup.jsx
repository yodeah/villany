// The course's existing bilingual templates are kept together with their content.
export function Markup({html}) {
  return html ? <div style={{display:'contents'}} dangerouslySetInnerHTML={{__html:html}} /> : null;
}
