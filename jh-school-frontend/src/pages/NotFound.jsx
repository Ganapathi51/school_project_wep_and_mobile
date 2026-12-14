import { Link } from 'react-router-dom'
import { PageHero } from '../components/PageHero'
import { buttonVariants } from '../components/ui/button'

export function NotFound() {
  return (
    <>
      <PageHero title="Page Not Found" current="404" />

      <section className="section-space">
        <div className="container-site text-center">
          <p className="font-display text-7xl font-semibold text-gold sm:text-8xl">
            404
          </p>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-7 text-muted">
            The page you are looking for does not exist.
          </p>
          <Link
            to="/"
            className={`${buttonVariants({ variant: 'primary' })} mt-7`}
          >
            Back to Home
          </Link>
        </div>
      </section>
    </>
  )
}
