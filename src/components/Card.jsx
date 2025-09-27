import React from 'react';

const Card = ({ title, children }) => {
  return (
    <>
      <span className='flex lg:mt-2  justify-center  text-white font-base bg-[#3d3d3d] py-2 rounded-md '>
        <img src={require('../assets/images/online.gif')} alt='online' className='w-[30px] mr-3' />
        {title}
      </span>
      {children}
    </>
  );
};

export default Card;
