import { useState } from 'react';
import {Link ,useNavigate } from "react-router-dom";
import { Col, Row, Button , Container, Tab, Tabs , Form , OverlayTrigger, Tooltip  } from 'react-bootstrap';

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
      <h6 className="subtitle mb-3">
        Whether you're looking to live solo or split a place search below
      </h6>
      <Container id="homepageContainer" className="py-3" >
        <Tabs id="homepage-tab" defaultActiveKey="listings" className="mb-3">
            <Tab className="homepage-tabs" eventKey="listings" title={
    <OverlayTrigger
      placement="top"
                overlay={<Tooltip id="house-tooltip">Rent a whole house or flat from a landlord or letting agent.
                  Search by description and location to find a property to rent on your own or with others.</Tooltip>}
    >
      <span style={{ cursor: 'help', borderBottom: '1px dotted currentColor' }}>
        House
      </span>
    </OverlayTrigger>
  }>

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
   <Button size="lg" className="ms-3" variant="primary">🢂</Button>
</Link>
       </Col></Row> </Form>
          </Tab>
            <Tab className="homepage-tabs" eventKey="sharedhomes"
  title={
    <OverlayTrigger
      placement="top"
      overlay={<Tooltip id="sharedhomes-tooltip">Find a room in an existing shared house.
        You'll be joining a household of current tenants, so each listing includes their bio and
        lifestyle details so you can see if you'd fit in.</Tooltip>}
    >
      <span style={{ cursor: 'help', borderBottom: '1px dotted currentColor' }}>
        Rooms
      </span>
    </OverlayTrigger>
  }
>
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
              <Button size="lg" className="ms-3" variant="primary">🢂</Button>
                 </Link></Col></Row></Tab>
            <Tab
  className="homepage-tabs"
  eventKey="HMORooms"
  title={
    <OverlayTrigger
      placement="top"
      overlay={<Tooltip id="hmo-tooltip">Rent a single room in a House in Multiple Occupation (HMO) —
        a property owned by a landlord and rented to three or more unrelated tenants.
        Each room is let individually, usually with shared kitchen and bathroom facilities, saves you time finding housemates.</Tooltip>}
    >
      <span style={{ cursor: 'help', borderBottom: '1px dotted currentColor' }}>
        HMO Room
      </span>
    </OverlayTrigger>
  }
>
          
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
              <Button size="lg" className="ms-3" variant="primary">🢂</Button>
            </Link></Col></Row>
          </Tab>
  
        </Tabs>
      </Container>
    </div>   
     
     <div className='text-center'>
        <br />
         <h4><strong>Find your housemates!</strong></h4>
       <h6 className="subtitle mb-3">
         
    Looking for someone to share with before you find a property? Browse profiles of people looking for a housemate. Each profile includes a bio, budget, and lifestyle details so you can find someone compatible to search with.
  </h6>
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
           
              <Button size="lg" className="ms-3" variant="primary">🢂</Button>
           </Link></Col></Row></div>
        
      </Container>
      </div>  
      </>
  );
}

