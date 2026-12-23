export function withLiquidGlass(html,css,js){
  const style='<style id="skybound-liquid-glass">\n'+css+'\n</style>';
  const script='<script id="skybound-liquid-glass-motion">\n'+js+'\n</script>';
  html=html.replace(/<style id="skybound-liquid-glass">[\s\S]*?<\/style>\s*/g,'')
    .replace(/<script id="skybound-liquid-glass-motion">[\s\S]*?<\/script>\s*/g,'');
  if(!html.includes('</head>')||!html.includes('</body>'))throw Error('Game HTML markers missing');
  return html.replace('</head>',style+'\n</head>').replace('</body>',script+'\n</body>');
}
