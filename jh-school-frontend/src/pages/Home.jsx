import { Hero } from '../components/home/Hero'
import { FeatureCards } from '../components/home/FeatureCards'
import { Welcome } from '../components/home/Welcome'
import { Teachers } from '../components/home/Teachers'
import { Minority } from '../components/home/Minority'
import { Experience } from '../components/home/Experience'
import { WhyChoose } from '../components/home/WhyChoose'

export function Home() {
  return (
    <>
      <Hero />
      <FeatureCards />
      <Welcome />
      <Teachers />
      <Minority />
      <Experience />
      <WhyChoose />
    </>
  )
}
