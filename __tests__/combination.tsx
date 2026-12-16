import { configure, mount } from 'enzyme';
import Adapter from 'enzyme-adapter-react-16';
import * as React from 'react';

import { RemoveScroll } from '../src';

configure({ adapter: new Adapter() });

const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

describe('Endpoint UI', () => {
  it('smoke', async () => {
    const wrapper = mount(<RemoveScroll>content</RemoveScroll>);
    expect(wrapper.html()).toContain('content');
    await tick();
    expect(wrapper.html()).toContain('content');
    expect(document.body.className).toBe('');
  });

  it('smoke', async () => {
    const wrapper = mount(<RemoveScroll inert>content</RemoveScroll>);
    expect(wrapper.html()).toContain('content');
    await tick();
    expect(wrapper.html()).toContain('content');
    expect(document.body.className).toBe('block-interactivity-2');
    wrapper.unmount();
    expect(document.body.className).toBe('');
  });

  it('forward', async () => {
    const wrapper = mount(
      <RemoveScroll forwardProps>
        <div>content</div>
      </RemoveScroll>
    );
    expect(wrapper.html()).toContain('content');
    await tick();
    expect(wrapper.html()).toContain('content');
    expect(document.body.className).toBe('');
  });
});

describe('selection and scroll locking', () => {
  const dispatchTouchMove = (target: HTMLElement, distance: number) => {
    const touch = { clientX: 0, clientY: distance };
    const event = new Event('touchmove', { bubbles: true, cancelable: true });
    Object.defineProperties(event, {
      touches: { value: [touch] },
      changedTouches: { value: [touch] },
    });
    target.dispatchEvent(event);

    return event.defaultPrevented;
  };

  it('keeps the lock for a collapsed selection outside an editable control', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const wrapper = mount(
      <RemoveScroll removeScrollBar={false}>
        <span>Dialog text</span>
        <input type="text" />
        <input type="checkbox" />
      </RemoveScroll>,
      { attachTo: container }
    );
    const selection = window.getSelection()!;

    try {
      await tick();
      const text = wrapper.find('span').getDOMNode() as HTMLElement;
      const input = wrapper.find('input[type="text"]').getDOMNode() as HTMLInputElement;
      const checkbox = wrapper.find('input[type="checkbox"]').getDOMNode() as HTMLInputElement;
      selection.collapse(document.body, 0);

      const wheel = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 10 });
      text.dispatchEvent(wheel);
      const lockedWheel = wheel.defaultPrevented;
      const lockedTouch = dispatchTouchMove(text, 10);

      selection.selectAllChildren(text);
      const selectedTextTouch = dispatchTouchMove(text, 15);

      input.focus();
      selection.collapse(document.body, 0);
      const editingCaretTouch = dispatchTouchMove(input, 10);

      checkbox.focus();
      selection.collapse(document.body, 0);
      const checkboxTouch = dispatchTouchMove(checkbox, 10);

      expect({ lockedWheel, lockedTouch, selectedTextTouch, editingCaretTouch, checkboxTouch }).toEqual({
        lockedWheel: true,
        lockedTouch: true,
        selectedTextTouch: false,
        editingCaretTouch: false,
        checkboxTouch: true,
      });
    } finally {
      selection.removeAllRanges();
      wrapper.unmount();
      container.remove();
    }
  });
});
