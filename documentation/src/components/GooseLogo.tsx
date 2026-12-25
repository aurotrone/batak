import { useColorMode } from '@docusaurus/theme-common';

export const BatakLogo = (props: { className?: string }) => {
  const { colorMode } = useColorMode();
  
  const logoSrc = colorMode === 'dark' 
    ? 'img/batak-logo-white.png' 
    : 'img/batak-logo-black.png';
  
  const logoAlt = 'batak logo';

  return (
    <img
      src={logoSrc}
      alt={logoAlt}
      className={props.className}
      style={{ height: 'auto', maxWidth: '100%' }}
    />
  );
};
