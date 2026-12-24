export default function Login() {
  return (
    <main className="login">
      <section className="login__card" aria-labelledby="login-heading">
        <h1 className="login__title" id="login-heading">
          Prisijungimas
        </h1>
        <form className="login__form" method="post" action="/login">
          <label className="login__label">
            Vartotojo vardas
            <input className="login__input" name="username" type="text" />
          </label>
          <label className="login__label">
            Slaptažodis
            <input className="login__input" name="password" type="password" />
          </label>
          <button className="login__button" type="submit">
            Prisijungti
          </button>
        </form>
      </section>
    </main>
  )
}
