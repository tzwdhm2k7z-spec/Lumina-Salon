import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Greeting from './Greeting';

describe('Greeting Component', () => {

  it('displays the correct greeting', () => {
    render(<Greeting name="Sara" />);
    expect(screen.getByText('Hello, Sara!')).toBeInTheDocument();
  });

  it('displays the name passed as a prop', () => {
    render(<Greeting name="Ahmed" />);
    expect(screen.getByText('Hello, Ahmed!')).toBeInTheDocument();
  });

  it('renders the greeting inside a heading', () => {
    render(<Greeting name="Halima" />);
    expect(
      screen.getByRole('heading', { name: 'Hello, Halima!' })
    ).toBeInTheDocument();
  });

  it('displays a different name correctly', () => {
    render(<Greeting name="Fatma" />);
    expect(screen.getByText('Hello, Fatma!')).toBeInTheDocument();
  });

});