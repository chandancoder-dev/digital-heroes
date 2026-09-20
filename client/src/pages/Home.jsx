import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import HowItWorks from "../components/HowItWorks";
import PrizePool from "../components/PrizePool";
import CharityImpact from "../components/CharityImpact";
import CTA from "../components/CTA";
import Footer from "../components/Footer";

function Home() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <HowItWorks />
        <PrizePool />
        <CharityImpact />
        <CTA />
      </main>

      <Footer />
    </>
  );
}

export default Home;
