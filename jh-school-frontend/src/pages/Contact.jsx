import { useState } from 'react'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import { PageHero } from '../components/PageHero'
import { Button } from '../components/ui/button'
import { Field, inputClass, textareaClass } from '../components/ui/form'
import { Reveal } from '../components/ui/reveal'
import { images, school } from '../data/school'

const initialState = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
}

const contactBlocks = [
  {
    icon: MapPin,
    label: 'Address',
    value: school.addressContact,
  },
  {
    icon: Phone,
    label: 'Phone',
    value: school.phoneDisplay,
    href: school.phoneHref,
  },
  {
    icon: Mail,
    label: 'Email',
    value: school.contactEmail,
    href: school.contactEmailHref,
  },
]

export function Contact() {
  const [form, setForm] = useState(initialState)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setError('')
    setStatus('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const requiredFields = ['name', 'email', 'phone', 'subject', 'message']
    const missing = requiredFields.some((field) => !form[field].trim())

    if (missing) {
      setError('Please complete all required fields.')
      return
    }

    const body = [
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      `Phone: ${form.phone}`,
      '',
      form.message,
    ].join('\n')

    const mailto = `mailto:${school.contactEmail}?subject=${encodeURIComponent(
      form.subject,
    )}&body=${encodeURIComponent(body)}`

    window.location.href = mailto
    setStatus(
      `Your email app should open with your message addressed to ${school.contactEmail}.`,
    )
  }

  return (
    <>
      <PageHero title="Contact Us" current="Contact Us" />

      <section className="section-space">
        <div className="container-site">
          <Reveal>
            <div className="grid overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-card lg:grid-cols-[0.9fr_1.1fr]">
              <img
                src={images.contact}
                alt="JH School"
                className="h-full min-h-[280px] w-full object-cover lg:min-h-[360px]"
                loading="lazy"
              />

              <div className="flex flex-col justify-center p-8 sm:p-10 lg:p-12">
                <h2 className="font-display text-3xl font-semibold leading-tight text-forest sm:text-4xl">
                  WE'D LOVE TO HEAR FROM YOU
                </h2>

                <p
                  dir="rtl"
                  lang="ar"
                  className="mt-7 text-right font-display text-2xl leading-relaxed text-forest sm:text-3xl"
                >
                  .طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ
                </p>
                <p className="mt-3 text-[13.5px] leading-6 text-muted">
                  Seeking knowledge is an obligation upon every Muslim.
                </p>
              </div>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
            <Reveal>
              <div className="rounded-3xl border border-forest/10 bg-white p-6 shadow-card sm:p-8">
                <h3 className="font-display text-2xl font-semibold leading-tight text-forest sm:text-3xl">
                  Get in touch by filling the form below
                </h3>

                <form
                  className="mt-6 grid gap-4 sm:grid-cols-2"
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <Field label="Name" htmlFor="contact-name" required>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      className={inputClass}
                      value={form.name}
                      onChange={handleChange}
                      autoComplete="name"
                      required
                    />
                  </Field>

                  <Field label="Email" htmlFor="contact-email" required>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      className={inputClass}
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="email"
                      required
                    />
                  </Field>

                  <Field label="Phone" htmlFor="contact-phone" required>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      className={inputClass}
                      value={form.phone}
                      onChange={handleChange}
                      autoComplete="tel"
                      required
                    />
                  </Field>

                  <Field label="Subject" htmlFor="contact-subject" required>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      className={inputClass}
                      value={form.subject}
                      onChange={handleChange}
                      required
                    />
                  </Field>

                  <Field
                    label="Message"
                    htmlFor="contact-message"
                    required
                    className="sm:col-span-2"
                  >
                    <textarea
                      id="contact-message"
                      name="message"
                      rows="7"
                      className={textareaClass}
                      value={form.message}
                      onChange={handleChange}
                      required
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <Button type="submit">
                      Send
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <p className="mt-3 text-[11px] leading-5 text-muted">
                      Submitting opens your email app with your message addressed
                      to {school.contactEmail}.
                    </p>
                    {error && (
                      <p
                        className="mt-2 text-[12px] font-medium text-red-700"
                        role="alert"
                      >
                        {error}
                      </p>
                    )}
                    {status && (
                      <p className="mt-2 text-[12px] font-medium text-success">
                        {status}
                      </p>
                    )}
                  </div>
                </form>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="space-y-4">
                {contactBlocks.map(({ icon: Icon, label, value, href }) => (
                  <div
                    key={label}
                    className="group rounded-2xl border border-forest/10 bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald transition-colors duration-300 group-hover:bg-forest group-hover:text-gold-200">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h4 className="mt-3 font-display text-lg font-semibold text-forest">
                      {label}
                    </h4>
                    {href ? (
                      <a
                        href={href}
                        className="mt-1 block break-words text-[12.5px] leading-6 text-muted transition-colors hover:text-emerald"
                      >
                        {value}
                      </a>
                    ) : (
                      <p className="mt-1 text-[12.5px] leading-6 text-muted">
                        {value}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          <Reveal className="mt-10">
            <div className="overflow-hidden rounded-3xl border border-forest/10 shadow-card">
              <iframe
                title="JH School location"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2766.5873104538755!2d79.55287371187481!3d11.294797857961859!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a54d07dfd36cd25%3A0x4f41000d87323d5f!2sJH%20School!5e0!3m2!1sen!2sin!4v1728384262803!5m2!1sen!2sin"
                width="100%"
                height="360"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block w-full border-0"
              />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  )
}
