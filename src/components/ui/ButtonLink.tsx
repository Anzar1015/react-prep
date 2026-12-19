import { Link, type LinkProps } from 'react-router';
import { buttonStyles, type ButtonStyleProps } from './buttonStyles';

type ButtonLinkProps = LinkProps & ButtonStyleProps;

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonStyles({ variant, size }, className)} {...props} />;
}
