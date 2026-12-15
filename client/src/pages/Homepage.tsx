import { useState } from 'react';
import {Link ,useNavigate } from "react-router-dom";
import { Col, Row, Button , Container, Tab, Tabs , Form  } from 'react-bootstrap';


export default function Homepage() {
  const navigate = useNavigate();
   const [searchInput, setSearchInput] =  useState('');
   const buildSearchLink = (basePath: string) => {
    const params = new URLSearchParams();
    if (searchInput) {
      params.append('search', searchInput);    }
    const query = params.toString();
   return query ? `${basePath}?${query}` : basePath;
  };

  return (
     <>
     <div className='text-center'>
      <h4><strong>Find your next home!</strong></h4>
      <h5 className="subtitle mb-3">
        Whether you're looking to live solo or split a place search below
      </h5>
      <Container id="homepageContainer" className="py-3" >
        <Tabs id="homepage-tab" defaultActiveKey="listings" className="mb-3">
          <Tab className="homepage-tabs" eventKey="listings" title="House">
       <Form>
          <Row className="align-items-center">
    <Col xs="auto">
     <Form.Label className="mb-0"> Search:</Form.Label>
    </Col>
    <Col>
      <Form.Control type="text" id="searchbar" className=" text-black w-100" 
      value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
      onKeyDown={(e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    navigate(buildSearchLink('/listings'));
  }
}}/>
     </Col>
 <Col xs="auto" >

</Col><Col xs="auto" >
<Link to={buildSearchLink('/listings')}>
    <Button variant="primary">Find a House for Rent</Button>
</Link>
       </Col></Row> </Form>
          </Tab>
          <Tab className="homepage-tabs" eventKey="sharedhomes" title="Rooms">
                  <Row className="align-items-center">
    <Col xs="auto">
     <Form.Label className="mb-0"> Search:</Form.Label>
    </Col>
    <Col>
<Form.Control type="text" id="searchbar" className="bg-white text-black w-100" 
      value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    navigate(buildSearchLink('/sharedhomes'));
  }
}}/>
    </Col> <Col xs="auto">
            <Link to={buildSearchLink('/sharedhomes')}>
              <Button className="ms-3" variant="primary">Find a Room to Rent</Button>
                 </Link></Col></Row></Tab>
                   <Tab className="homepage-tabs" eventKey="HMORooms" title="HMO Room">
                  <Row className="align-items-center">
    <Col xs="auto">
     <Form.Label className="mb-0"> Search:</Form.Label>
    </Col>
    <Col>
<Form.Control type="text" id="searchbar" className="bg-white text-black w-100" 
      value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    navigate(buildSearchLink('/hmorooms'));
  }
}}/>
    </Col> <Col xs="auto">
            <Link to={buildSearchLink('/hmorooms')}>
              <Button className="ms-3" variant="primary">Find a HMO Room to Rent</Button>
            </Link></Col></Row>
          </Tab>
  
        </Tabs>
      </Container>
    </div>   
     
     <div className='text-center'>
        <br />
         <h4><strong>Find your housemates!</strong></h4>
      <h5 className="subtitle mb-3">
       To find your next housemates search below
      </h5>
        <Container id="homepageContainer" className="py-3" >
         < div className='bg-white p-4 rounded-3'>
       <Row className="align-items-center"><Col xs="auto" >
     <Form.Label className="mb-0"> Search:</Form.Label>
    </Col>
    <Col>
<Form.Control type="text" id="searchbar" className="bg-white text-black w-100" 
      value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    navigate(buildSearchLink('/housemates'));
  }
}}/>
    </Col> <Col xs="auto">
            <Link to={buildSearchLink('/housemates')}>
           
              <Button className="ms-3" variant="primary">Find Housemates to Share with</Button>
           </Link></Col></Row></div>
        
      </Container>
      </div>  
      </>
  );
}

